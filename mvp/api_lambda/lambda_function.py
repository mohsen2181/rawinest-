"""
RawiNest MVP — Serverless API Lambda (Python 3.12, boto3 built-in).

Routes (via API Gateway HTTP API + CloudFront /api/*):
  - GET  /api/health
  - GET  /api/stories
  - POST /api/generate   (live Amazon Bedrock Converse API + Guardrail -> saved to DynamoDB)
  - POST /api/tts        (Amazon Polly Arabic TTS cached in S3 -> served via CloudFront /audio/*)
"""

import difflib
import hashlib
import json
import os
import random
import re
import time
import uuid
from pathlib import Path

import boto3
from botocore.exceptions import ClientError

TABLE_NAME = os.environ["TABLE_NAME"]
WAITLIST_TABLE_NAME = os.environ.get("WAITLIST_TABLE_NAME", "")
PROGRESS_TABLE_NAME = os.environ.get("PROGRESS_TABLE_NAME", "")
BUCKET_NAME = os.environ["BUCKET_NAME"]
BEDROCK_MODEL_ID = os.environ.get(
    "BEDROCK_MODEL_ID", "us.anthropic.claude-sonnet-4-6"
)
PROOFREAD_MODEL_ID = os.environ.get(
    "PROOFREAD_MODEL_ID", "us.anthropic.claude-sonnet-4-6"
)
GUARDRAIL_ID = os.environ.get("GUARDRAIL_ID", "")
GUARDRAIL_VERSION = os.environ.get("GUARDRAIL_VERSION", "DRAFT")
ADMIN_EMAILS = {
    e.strip().lower()
    for e in os.environ.get("ADMIN_EMAILS", "mohsen2181@gmail.com").split(",")
    if e.strip()
}
COGNITO_POOL_ID = os.environ.get("COGNITO_POOL_ID", "us-east-1_FF7gy0uwn")

dynamodb = boto3.resource("dynamodb").Table(TABLE_NAME)
bedrock = boto3.client("bedrock-runtime")
polly = boto3.client("polly")
s3 = boto3.client("s3")

TIER_RULES = {
    "sprout": "Ages 2-5: 1 very short simple sentence per scene, everyday words, warm tone.",
    "explorer": "Ages 6-9: 1-2 engaging sentences per scene, fun fact or gentle moral.",
    "navigator": "Ages 10-14: 2 richer sentences per scene, engaging plot (mystery, science, heritage, sports).",
}


def _response(code: int, payload):
    return {
        "statusCode": code,
        "headers": {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
        },
        "body": json.dumps(payload, ensure_ascii=False),
    }


def _extract_json(raw_text: str) -> dict:
    cleaned = raw_text.strip()
    cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
    cleaned = re.sub(r"\s*```$", "", cleaned)
    return json.loads(cleaned)


def _load_seed_stories() -> list:
    seed_path = Path(__file__).resolve().parent / "stories.json"
    if seed_path.exists():
        return json.loads(seed_path.read_text(encoding="utf-8"))
    return []


_NAMES_KB_INDEX = None
_NAMES_KB_PHONETIC = None


def _name_phonetic_key(s: str) -> str:
    """Normalize FR/EN/DE/ES Latin spelling variants into one phonetic lookup key."""
    x = (s or "").strip().lower()
    for src, dst in (
        ("è", "e"), ("é", "e"), ("ê", "e"), ("ë", "e"),
        ("à", "a"), ("â", "a"), ("ä", "a"),
        ("ï", "i"), ("î", "i"),
        ("ô", "o"), ("ö", "o"),
        ("ü", "u"), ("û", "u"),
        ("ç", "s"), ("-", ""), (" ", ""), ("'", ""),
    ):
        x = x.replace(src, dst)
    # Common European transliteration swaps
    x = x.replace("ou", "u").replace("oo", "u").replace("ee", "i").replace("dj", "j")
    x = x.replace("ai", "a").replace("ay", "a").replace("ey", "a").replace("ei", "i")
    x = x.replace("ph", "f").replace("q", "k").replace("y", "i").replace("j", "i")
    # Collapse repeated letters (e.g. ss->s, mm->m, nn->n, ll->l)
    x = re.sub(r"(.)\1+", r"\1", x)
    # Strip trailing silent e / h
    if len(x) > 3 and x.endswith(("e", "h")):
        x = x[:-1]
    return x


def _resolve_arabic_name(raw_name: str) -> tuple[str, str]:
    """Return (canonical_arabic_name, gender) via exact -> phonetic -> fuzzy KB lookup."""
    global _NAMES_KB_INDEX, _NAMES_KB_PHONETIC
    if _NAMES_KB_INDEX is None:
        idx = {}
        ph_idx = {}
        kb_path = Path(__file__).resolve().parent / "arabic_names_kb.json"
        if kb_path.exists():
            try:
                for entry in json.loads(kb_path.read_text(encoding="utf-8")):
                    ar = (entry.get("ar") or "").strip()
                    gender = (entry.get("gender") or "").strip()
                    if not ar:
                        continue
                    val = (ar, gender)
                    idx[ar] = val
                    idx[re.sub(r"[\u064B-\u065F\u0670]", "", ar)] = val
                    for alias in entry.get("aliases", []):
                        key = str(alias).strip().lower()
                        if key:
                            idx[key] = val
                            pk = _name_phonetic_key(key)
                            if pk and pk not in ph_idx:
                                ph_idx[pk] = val
            except Exception as exc:
                print(f"Failed to load arabic_names_kb.json: {exc}")
        _NAMES_KB_INDEX = idx
        _NAMES_KB_PHONETIC = ph_idx

    cleaned = (raw_name or "سَامِي").strip()[:40]
    lookup = cleaned.lower()
    lookup_ascii = (
        lookup.replace("è", "e").replace("é", "e").replace("ê", "e")
        .replace("ë", "e").replace("ï", "i").replace("î", "i")
        .replace("à", "a").replace("â", "a").replace("ü", "u")
    )
    # 1. Exact Arabic / Latin match
    if lookup in _NAMES_KB_INDEX:
        return _NAMES_KB_INDEX[lookup]
    if lookup_ascii in _NAMES_KB_INDEX:
        return _NAMES_KB_INDEX[lookup_ascii]
    plain = re.sub(r"[\u064B-\u065F\u0670]", "", cleaned)
    if plain in _NAMES_KB_INDEX:
        return _NAMES_KB_INDEX[plain]
    # 2. Phonetic alias match (handles youssef/yusef/youseef, yasmin/jasmeen/yasmyn, soulayman/souleymann)
    pk = _name_phonetic_key(lookup_ascii)
    if pk in _NAMES_KB_PHONETIC:
        return _NAMES_KB_PHONETIC[pk]
    # 3. High-confidence fuzzy match against Latin aliases (never mangles short/unrelated names)
    if len(lookup_ascii) >= 4 and lookup_ascii.isascii():
        close = difflib.get_close_matches(pk, _NAMES_KB_PHONETIC.keys(), n=1, cutoff=0.86)
        if close:
            return _NAMES_KB_PHONETIC[close[0]]
    return cleaned, ""


PLAN_LIMITS = {
    "free":   {"max_children": 1, "max_letters": 3,  "ai_stories_per_month": 2},
    "plus":   {"max_children": 3, "max_letters": 28, "ai_stories_per_month": 10},
    "family": {"max_children": 5, "max_letters": 28, "ai_stories_per_month": 25},
}


def _current_month() -> str:
    return time.strftime("%Y-%m", time.gmtime())


def _get_account_entitlements(owner_id: str) -> dict:
    plan = "free"
    ai_month = _current_month()
    ai_used = 0
    if PROGRESS_TABLE_NAME and owner_id:
        uid = owner_id.split(":", 1)[1] if ":" in owner_id else owner_id
        try:
            tbl = boto3.resource("dynamodb").Table(PROGRESS_TABLE_NAME)
            raw = (tbl.get_item(Key={"user_id": uid}).get("Item") or {}).get("payload")
            if raw:
                doc = json.loads(raw)
                p = str(doc.get("plan") or "free").lower()
                if p in PLAN_LIMITS:
                    plan = p
                if doc.get("ai_month") == ai_month:
                    ai_used = int(doc.get("ai_stories_used") or 0)
        except Exception:
            pass
    return {"plan": plan, "limits": PLAN_LIMITS[plan], "ai_month": ai_month, "ai_stories_used": ai_used}


def _increment_ai_usage(owner_id: str, ai_month: str) -> None:
    if not PROGRESS_TABLE_NAME or not owner_id:
        return
    uid = owner_id.split(":", 1)[1] if ":" in owner_id else owner_id
    try:
        tbl = boto3.resource("dynamodb").Table(PROGRESS_TABLE_NAME)
        item = tbl.get_item(Key={"user_id": uid}).get("Item") or {}
        doc = json.loads(item["payload"]) if item.get("payload") else {}
        prev_used = int(doc.get("ai_stories_used") or 0) if doc.get("ai_month") == ai_month else 0
        doc["ai_month"] = ai_month
        doc["ai_stories_used"] = prev_used + 1
        tbl.put_item(
            Item={
                "user_id": uid,
                "updated_at": int(time.time()),
                "payload": json.dumps(doc, ensure_ascii=False),
            }
        )
    except Exception:
        pass


def _get_jwt_user_id(event) -> str:
    claims = (
        event.get("requestContext", {})
        .get("authorizer", {})
        .get("jwt", {})
        .get("claims", {})
    )
    return (claims.get("sub") or "").strip()[:80]


def _get_jwt_email(event) -> str:
    claims = (
        event.get("requestContext", {})
        .get("authorizer", {})
        .get("jwt", {})
        .get("claims", {})
    )
    return (claims.get("email") or "").strip().lower()[:160]


def _is_admin_event(event) -> tuple[bool, str]:
    email = _get_jwt_email(event)
    if not email:
        return False, ""
    return (email in ADMIN_EMAILS), email


def _scan_all_items(table) -> list:
    items = []
    resp = table.scan()
    items.extend(resp.get("Items") or [])
    while resp.get("LastEvaluatedKey"):
        resp = table.scan(ExclusiveStartKey=resp["LastEvaluatedKey"])
        items.extend(resp.get("Items") or [])
    return items


def _get_cognito_email_map() -> dict:
    out = {}
    try:
        cidp = boto3.client("cognito-idp")
        resp = cidp.list_users(UserPoolId=COGNITO_POOL_ID, Limit=60)
        for u in resp.get("Users") or []:
            attrs = {a["Name"]: a["Value"] for a in u.get("Attributes") or []}
            sub = (attrs.get("sub") or "").strip()
            em = (attrs.get("email") or "").strip().lower()
            if sub and em:
                out[sub] = {"email": em, "status": u.get("UserStatus", "")}
    except Exception as exc:
        print(f"Admin Cognito lookup skipped: {exc}")
    return out


ALLOWED_FUNNEL_EVENTS = {
    "landing_view",
    "story_demo_started",
    "account_created",
    "story_generated",
    "story_audio_played",
    "vocabulary_clicked",
    "story_revisited",
}


def _record_funnel_event(ev_name: str) -> bool:
    if not PROGRESS_TABLE_NAME or ev_name not in ALLOWED_FUNNEL_EVENTS:
        return False
    tbl = boto3.resource("dynamodb").Table(PROGRESS_TABLE_NAME)
    resp = tbl.get_item(Key={"user_id": "_metrics:funnel"})
    raw = (resp.get("Item") or {}).get("payload")
    try:
        data = json.loads(raw) if raw else {}
    except Exception:
        data = {}
    totals = data.get("totals") if isinstance(data.get("totals"), dict) else {}
    totals[ev_name] = int(totals.get(ev_name) or 0) + 1
    data["totals"] = totals
    data["updated_at"] = int(time.time())
    tbl.put_item(Item={"user_id": "_metrics:funnel", "payload": json.dumps(data), "updated_at": int(time.time())})
    return True


def _get_funnel_totals() -> dict:
    if not PROGRESS_TABLE_NAME:
        return {}
    tbl = boto3.resource("dynamodb").Table(PROGRESS_TABLE_NAME)
    raw = (tbl.get_item(Key={"user_id": "_metrics:funnel"}).get("Item") or {}).get("payload")
    try:
        return (json.loads(raw) if raw else {}).get("totals") or {}
    except Exception:
        return {}


def _get_progress(user_id: str) -> dict:
    if not PROGRESS_TABLE_NAME or not user_id:
        return {}
    tbl = boto3.resource("dynamodb").Table(PROGRESS_TABLE_NAME)
    resp = tbl.get_item(Key={"user_id": user_id})
    item = resp.get("Item") or {}
    raw = item.get("payload")
    if not raw:
        return {}
    try:
        return json.loads(raw)
    except Exception:
        return {}


def _put_progress(user_id: str, data: dict) -> dict:
    if not PROGRESS_TABLE_NAME or not user_id:
        return {"error": "Progress table not configured"}
    # Preserve server-managed plan & monthly AI usage (clients cannot self-upgrade plan!)
    existing = _get_progress(user_id)
    cur_plan = str(existing.get("plan") or "free").lower()
    if cur_plan not in PLAN_LIMITS:
        cur_plan = "free"
    cur_month = _current_month()
    cur_used = int(existing.get("ai_stories_used") or 0) if existing.get("ai_month") == cur_month else 0

    safe = {
        "childName": str(data.get("childName") or "")[:40],
        "stars": int(data.get("stars") or 0),
        "streak": max(1, int(data.get("streak") or 1)),
        "completed": list(data.get("completed") or [])[:200],
        "words": list(data.get("words") or [])[:500],
        "letters": list(data.get("letters") or [])[:28],
        "puzzleDone": list(data.get("puzzleDone") or [])[:200],
        "lastRead": data.get("lastRead") if isinstance(data.get("lastRead"), dict) else None,
        "activeChildId": str(data.get("activeChildId") or "")[:40],
        "children": list(data.get("children") or [])[:PLAN_LIMITS[cur_plan]["max_children"]],
        "plan": cur_plan,
        "ai_month": cur_month,
        "ai_stories_used": cur_used,
        "updated_at": int(time.time()),
    }
    tbl = boto3.resource("dynamodb").Table(PROGRESS_TABLE_NAME)
    tbl.put_item(
        Item={
            "user_id": user_id,
            "updated_at": safe["updated_at"],
            "payload": json.dumps(safe, ensure_ascii=False),
        }
    )
    return safe


def _get_story_by_id(story_id: str) -> dict | None:
    sid = (story_id or "").strip()[:80]
    if not sid:
        return None
    for s in _load_seed_stories():
        if s.get("story_id") == sid:
            return s
    try:
        resp = dynamodb.get_item(Key={"story_id": sid})
        item = resp.get("Item")
        if item and "payload" in item:
            return json.loads(item["payload"])
    except Exception:
        pass
    return None


def _list_stories(owner_id: str = "") -> list:
    generated = []
    if owner_id:
        try:
            resp = dynamodb.scan(Limit=100)
            items = [
                it for it in resp.get("Items", [])
                if it.get("owner_id") == owner_id
            ]
            items.sort(key=lambda x: x.get("created_at", 0), reverse=True)
            for item in items:
                if "payload" in item:
                    parsed = json.loads(item["payload"])
                    if parsed.get("status") not in ("generating", "error"):
                        generated.append(parsed)
        except Exception:
            pass
    return generated + _load_seed_stories()


_KB_CACHE: dict = {}


def _load_kb_doc(name: str, default):
    if name in _KB_CACHE:
        return _KB_CACHE[name]
    try:
        obj = s3.get_object(Bucket=BUCKET_NAME, Key=f"kb/{name}")
        data = json.loads(obj["Body"].read().decode("utf-8"))
        _KB_CACHE[name] = data
        return data
    except Exception:
        return default


def _build_kb_context(age_tier: str, topic: str) -> str:
    rules_doc = _load_kb_doc("tashkeel_rules.json", {})
    vocab_doc = _load_kb_doc("vocabulary_by_tier.json", {})
    facts_doc = _load_kb_doc("topic_facts.json", {})

    parts = []
    rules = rules_doc.get("rules", [])
    if rules:
        parts.append("Arabic grammar & tashkeel rules to follow:\n- " + "\n- ".join(rules))
    vocab = vocab_doc.get(age_tier, [])
    if vocab:
        parts.append(f"Suggested target Arabic vocabulary for {age_tier}: " + ", ".join(vocab[:6]))
    fact = facts_doc.get(topic)
    if fact:
        parts.append(f"Accurate fact to weave naturally into the '{topic}' story: {fact}")
    return "\n\n".join(parts)


def _answer_from_kb(question: str, lang: str = "en") -> dict:
    q = (question or "").strip()[:400]
    if not q:
        return {"error": "Please enter a question."}

    faq = _load_kb_doc("parent_faq.json", [])
    facts = _load_kb_doc("topic_facts.json", {})
    rules = _load_kb_doc("tashkeel_rules.json", {})
    kb_blob = json.dumps({"faq": faq, "topic_facts": facts, "tashkeel_rules": rules}, ensure_ascii=False)

    system = [
        {
            "text": (
                f"You are the friendly RawiNest Learning Helper. Reply concisely and warmly in language code '{lang}'. "
                "Ground your answer primarily in the RawiNest Knowledge Base below. "
                "Keep answers practical, encouraging, and strictly child-safe (max 3-4 sentences)."
            )
        }
    ]
    user_msg = f"Knowledge Base:\n{kb_blob}\n\nQuestion: {q}"

    kwargs = {
        "modelId": BEDROCK_MODEL_ID,
        "system": system,
        "messages": [{"role": "user", "content": [{"text": user_msg}]}],
        "inferenceConfig": {"maxTokens": 500, "temperature": 0.3},
    }
    if GUARDRAIL_ID:
        kwargs["guardrailConfig"] = {
            "guardrailIdentifier": GUARDRAIL_ID,
            "guardrailVersion": GUARDRAIL_VERSION,
        }
    resp = bedrock.converse(**kwargs)
    answer = resp["output"]["message"]["content"][0]["text"].strip()
    return {"question": q, "answer": answer, "language": lang, "grounded": True}


COMMON_TASHKEEL_FIXES = {
    "يَقْرِرُ": "يُقَرِّرُ",
    "يَقَرِّرُ": "يُقَرِّرُ",
    "تَقْرِرُ": "تُقَرِّرُ",
    "نَقْرِرُ": "نُقَرِّرُ",
    "أَقْرِرُ": "أُقَرِّرُ",
    "قَرَرَ": "قَرَّرَ",
    "يُقَرِرُ": "يُقَرِّرُ",
}


def _fix_tashkeel(text: str) -> str:
    if not isinstance(text, str):
        return text
    out = text
    for wrong, right in COMMON_TASHKEEL_FIXES.items():
        out = out.replace(wrong, right)
    return out


def _sanitize_story_tashkeel(story: dict) -> dict:
    if "title_ar_tashkeel" in story:
        story["title_ar_tashkeel"] = _fix_tashkeel(story["title_ar_tashkeel"])
    for sc in story.get("scenes", []):
        if "text_ar_tashkeel" in sc:
            sc["text_ar_tashkeel"] = _fix_tashkeel(sc["text_ar_tashkeel"])
        for line in sc.get("dialogue", []):
            if "text_ar_tashkeel" in line:
                line["text_ar_tashkeel"] = _fix_tashkeel(line["text_ar_tashkeel"])
        for g in sc.get("glossary", []):
            if "word_ar" in g:
                g["word_ar"] = _fix_tashkeel(g["word_ar"])
        for ch in sc.get("choices", []):
            for k in ("label_ar", "outcome_ar"):
                if k in ch:
                    ch[k] = _fix_tashkeel(ch[k])
    for q in story.get("questions", []):
        if "question_ar" in q:
            q["question_ar"] = _fix_tashkeel(q["question_ar"])
        q["options_ar"] = [_fix_tashkeel(o) for o in q.get("options_ar", [])]
    return story


def _proofread_tashkeel_pass2(story: dict) -> dict:
    """
    Fast second-pass Arabic linguist review (temperature=0.0).
    Corrects tashkeel (especially Form II/III/IV verbs, shadda, hamza, and case endings).
    Fails open safely to the original story so generation never breaks.
    """
    fields = {
        "title_ar_tashkeel": story.get("title_ar_tashkeel", ""),
        "scenes": [
            {
                "scene_number": sc.get("scene_number"),
                "text_ar_tashkeel": sc.get("text_ar_tashkeel", ""),
                "dialogue": [
                    {"text_ar_tashkeel": ln.get("text_ar_tashkeel", "")}
                    for ln in sc.get("dialogue", [])
                ],
                "glossary": [g.get("word_ar", "") for g in sc.get("glossary", [])],
                "choices": [
                    {
                        "label_ar": ch.get("label_ar", ""),
                        "outcome_ar": ch.get("outcome_ar", ""),
                    }
                    for ch in sc.get("choices", [])
                ],
            }
            for sc in story.get("scenes", [])
        ],
        "questions": [
            {
                "question_ar": q.get("question_ar", ""),
                "options_ar": q.get("options_ar", []),
            }
            for q in story.get("questions", [])
        ],
    }

    system = [
        {
            "text": (
                "You are a senior Classical Arabic (Fusha) linguist, children's book editor, and factual accuracy reviewer. "
                "Check and fix ONLY Arabic diacritics (tashkeel), shadda placement, hamza, grammar case endings, "
                "and any factual/biological/real-world impossibility (e.g. animals behaving unrealistically or wrong science facts). "
                "Pay special attention to:\n"
                "- Form II/III/IV present-tense verbs take damma on the prefix (e.g. يُقَرِّرُ not يَقْرِرُ, يُفَكِّرُ, يُعَلِّمُ, يُسَاعِدُ, يُشَارِكُ)\n"
                "- Subjunctive after أَنْ / لِـ (e.g. أَنْ يَكْتُبَ, لِيُشَارِكَهَا)\n"
                "- Genitive (kasra) after prepositions (فِي, إِلَى, عَلَى, مِنْ, عَنْ, مَعَ)\n"
                "- Sun-letter shadda after الـ (e.g. الشَّمْسُ, السَّمَاءُ, النَّجْمُ, الصَّبَاحُ, الطَّرِيقُ)\n"
                "- Geminated kinship/common words (e.g. جَدِّي, جَدَّتِي, أُمِّي, أَبِي, كُلُّ, هِيَ, هُوَ)\n"
                "- Accurate hamza placement (أَسَدٌ, إِلَى, مَسَاءٍ, قِرَاءَةٌ, سُؤَالٌ)\n"
                "- Keep boy/girl verb and pronoun agreement 100% consistent.\n"
                "- Do NOT change the hero's exact Arabic name, story topic, or array lengths.\n"
                "Return ONLY valid raw JSON matching the exact input structure, with no markdown or commentary."
            )
        }
    ]

    try:
        kwargs = {
            "modelId": PROOFREAD_MODEL_ID,
            "system": system,
            "messages": [{"role": "user", "content": [{"text": json.dumps(fields, ensure_ascii=False)}]}],
            "inferenceConfig": {"maxTokens": 4096, "temperature": 0.0},
        }
        if GUARDRAIL_ID:
            kwargs["guardrailConfig"] = {
                "guardrailIdentifier": GUARDRAIL_ID,
                "guardrailVersion": GUARDRAIL_VERSION,
            }
        resp = bedrock.converse(**kwargs)
        corrected = _extract_json(resp["output"]["message"]["content"][0]["text"])

        if isinstance(corrected.get("title_ar_tashkeel"), str):
            story["title_ar_tashkeel"] = corrected["title_ar_tashkeel"]

        c_scenes = corrected.get("scenes", [])
        for i, sc in enumerate(story.get("scenes", [])):
            if i >= len(c_scenes):
                break
            cs = c_scenes[i]
            if isinstance(cs.get("text_ar_tashkeel"), str):
                sc["text_ar_tashkeel"] = cs["text_ar_tashkeel"]
            c_dlg = cs.get("dialogue", [])
            for j, ln in enumerate(sc.get("dialogue", [])):
                if j < len(c_dlg) and isinstance(c_dlg[j].get("text_ar_tashkeel"), str):
                    ln["text_ar_tashkeel"] = c_dlg[j]["text_ar_tashkeel"]
            c_gl = cs.get("glossary", [])
            for j, g in enumerate(sc.get("glossary", [])):
                if j < len(c_gl) and isinstance(c_gl[j], str):
                    g["word_ar"] = c_gl[j]
            c_ch = cs.get("choices", [])
            for j, ch in enumerate(sc.get("choices", [])):
                if j < len(c_ch):
                    if isinstance(c_ch[j].get("label_ar"), str):
                        ch["label_ar"] = c_ch[j]["label_ar"]
                    if isinstance(c_ch[j].get("outcome_ar"), str):
                        ch["outcome_ar"] = c_ch[j]["outcome_ar"]

        c_qs = corrected.get("questions", [])
        for i, q in enumerate(story.get("questions", [])):
            if i >= len(c_qs):
                break
            cq = c_qs[i]
            if isinstance(cq.get("question_ar"), str):
                q["question_ar"] = cq["question_ar"]
            if isinstance(cq.get("options_ar"), list) and len(cq["options_ar"]) == len(q.get("options_ar", [])):
                q["options_ar"] = cq["options_ar"]

        story["proofread"] = True
    except Exception:
        story["proofread"] = False
    return story


LENGTH_RULES = {
    "short":  "Generate EXACTLY 3 scenes. Keep each scene concise (1-2 short sentences, ~5 min read).",
    "medium": "Generate EXACTLY 4 scenes. Give each scene 2 engaging sentences (~10 min read).",
    "long":   "Generate EXACTLY 5 scenes. Give each scene 2-3 vivid but compact sentences (~15 min read).",
}

LANGUAGE_RULES = {
    "ar":        "Language mode: pure Modern Standard Arabic (Fusha) with accurate tashkeel.",
    "bilingual": "Language mode: bilingual companion learning — keep Arabic sentences clear and include 3 rich vocabulary glossary words per scene with accurate en/fr/de/es translations.",
    "en":        "Language mode: learner-friendly Arabic — use simpler high-frequency words and short sentences, with 3-4 helpful glossary translations per scene.",
    "support":   "Language mode: learner-support Arabic — use gentle, easy-to-follow sentences and 3-4 glossary translations per scene.",
}


TOPIC_FACT_ANCHORS = {
    "space": [
        "The Earth orbits the Sun once every 365 days, giving us the four seasons.",
        "The Moon does not make its own light — it reflects sunlight back to Earth.",
        "Mars is called the Red Planet because iron dust covers its surface.",
        "Jupiter is the largest planet in our solar system.",
        "Stars appear tiny because they are very far away, even though many are larger than the Sun.",
    ],
    "animals": [
        "Camels store fat in their humps to survive long journeys in the desert.",
        "Owls can turn their heads much farther than humans to spot movement in the dark.",
        "Dolphins are mammals that come up to the surface to breathe air through their blowhole.",
        "Honeybees dance to tell other bees where to find sweet flowers.",
        "Penguins cannot fly, but they are fast, skillful swimmers.",
    ],
    "football": [
        "A standard football team has 11 players on the pitch, including the goalkeeper.",
        "Good teamwork and accurate passing win more games than playing alone.",
        "Warming up and stretching before playing helps protect muscles and keeps players safe.",
        "Only the goalkeeper may use their hands inside the penalty area.",
    ],
    "science": [
        "Plants use sunlight, water, and carbon dioxide to make their own food in their leaves.",
        "Water turns into vapor when heated and condenses into clouds when cooled.",
        "Magnets pull objects made of iron or steel, and opposite poles attract each other.",
        "Sound travels through vibrations in the air, water, or solid objects.",
    ],
    "ocean": [
        "About 70 percent of Earth's surface is covered by oceans.",
        "Coral reefs are living ecosystems that give shelter to thousands of sea creatures.",
        "Octopuses have three hearts and can change color to blend into rocks.",
        "Sea turtles travel thousands of kilometers to lay eggs on the same beaches.",
    ],
    "heritage": [
        "Ibn Battuta was a famous medieval traveler who explored Africa, Asia, and Europe for nearly 30 years.",
        "Al-Khwarizmi was a pioneering scholar in Baghdad whose work gave us the word 'algorithm' and algebra.",
        "Maryam al-Asturlabi built precision astrolabes in Aleppo that helped travelers navigate by the stars.",
        "Traditional Arabic courtyards use shade, arches, and water fountains to stay cool in summer.",
    ],
    "cooking": [
        "Washing hands and fresh vegetables before cooking keeps food safe and healthy.",
        "Measuring ingredients carefully helps bread and cakes rise and taste balanced.",
        "Olive oil is pressed from olives and is a healthy staple across Mediterranean kitchens.",
        "Yeast helps bread dough rise gently by releasing tiny bubbles of air.",
    ],
    "nature": [
        "Trees release oxygen and give shade and homes to birds and insects.",
        "Earthworms keep garden soil healthy by loosening it and mixing in nutrients.",
        "Seasons change because Earth tilts slightly as it orbits the Sun.",
        "Morning dew forms when warm air cools down overnight near plants and grass.",
    ],
}


def _generate_story(
    child_name: str,
    age_tier: str,
    topic: str,
    multi_character: bool = False,
    characters: list | None = None,
    owner_id: str = "",
    story_language: str = "ar",
    story_length: str = "short",
    subtopic: str = "",
    review_words: list | None = None,
    companion: str = "",
    moral_value: str = "",
    parent_note: str = "",
    child_id: str = "",
    avoid_titles: list | None = None,
    story_id_override: str = "",
    always_proofread: bool = False,
) -> dict:
    raw_name = (child_name or "سَامِي").strip()[:40]
    name, hero_gender = _resolve_arabic_name(raw_name)
    gender_rule = (
        " The hero is FEMALE — strictly use feminine Arabic verbs, adjectives, and pronouns with exact tashkeel "
        "(e.g. ذَهَبَتْ، نَظَرَتْ، رَكِبَتْ، قَالَتْ، رَأَتْ، دَخَلَتْ، تَذْهَبُ، تَنْظُرُ، تُحِبُّ، تُفَكِّرُ، تُسَاعِدُ، "
        "سَعِيدَةً، شُجَاعَةً، كِتَابُهَا، صَدِيقُهَا). "
        "CRITICAL waṣl rule: before الـ write kasra on ta marbuta/ta (e.g. ذَهَبَتِ البِنْتُ، نَظَرَتِ الطِّفْلَةُ، قَالَتِ الأُمُّ)."
        if hero_gender == "girl"
        else (
            " The hero is MALE — strictly use masculine Arabic verbs, adjectives, and pronouns with exact tashkeel "
            "(e.g. ذَهَبَ، نَظَرَ، رَكِبَ، قَالَ، رَأَى، دَخَلَ، يَذْهَبُ، يَنْظُرُ، يُحِبُّ، يُفَكِّرُ، يُسَاعِدُ، "
            "سَعِيدًا، شُجَاعًا، كِتَابُهُ، صَدِيقُهُ)."
            if hero_gender == "boy"
            else ""
        )
    )
    latin_name_rule = (
        f" In ALL English/French/German/Spanish translations, ALWAYS keep the hero's exact Latin name as '{raw_name}' "
        "(do not rename or respell it, e.g. never change 'Emna' to 'Amina')."
        if re.search(r"[A-Za-z]", raw_name)
        else ""
    )
    facts_list = TOPIC_FACT_ANCHORS.get((topic or "").strip().lower(), [])
    fact_anchor = random.choice(facts_list) if facts_list else ""
    fact_rule = (
        f" Verified educational fact to weave naturally into the story: \"{fact_anchor}\" "
        "Do NOT contradict this fact and do NOT invent unverified scientific or historical claims. "
        f"Keep ALL scenes strictly focused on the chosen subject ({topic})."
        if fact_anchor
        else f" Keep ALL scenes strictly focused on the chosen subject ({topic}) and avoid unrealistic facts."
    )
    name_rule = (
        f" Always spell the hero's Arabic name EXACTLY as '{name}' (do not alter its letters or diacritics)."
        + latin_name_rule
        + gender_rule
        + fact_rule
    )
    tier_rule = TIER_RULES.get(age_tier, TIER_RULES["explorer"])

    lang_key = (story_language or "ar").strip().lower()
    if lang_key not in LANGUAGE_RULES:
        lang_key = "ar"
    len_key = (story_length or "short").strip().lower()
    if len_key not in LENGTH_RULES:
        len_key = "short"
    lang_rule = LANGUAGE_RULES[lang_key]
    len_rule = LENGTH_RULES[len_key]

    valid_cast = ["grandpa", "grandma", "dad", "mom", "child"]
    selected = [c for c in (characters or valid_cast) if c in valid_cast] or valid_cast
    cast_names = ", ".join(["narrator"] + selected)

    cast_rule = (
        f" Include this exact cast: {cast_names}. "
        "For EACH scene, include a 'dialogue' array of exactly 2 short spoken lines with keys "
        f"{{speaker (one of: {cast_names}), name_ar, text_ar_tashkeel, text_ar_plain}}. "
        if multi_character
        else ""
    )

    kb_context = _build_kb_context(age_tier, topic)
    kb_block = f"\n\nKnowledge Base Grounding:\n{kb_context}\n" if kb_context else ""

    schema_instructions = (
        " Include 1 interactive choice inside scene 2. "
        "Output ONLY JSON with this exact schema:\n"
        '{"title_ar_tashkeel":"...","title_ar_plain":"...","emoji":"single emoji",'
        '"title_translations":{"en":"...","fr":"...","de":"...","es":"..."},'
        f'"age_tier":"{age_tier}","topic":"{topic}","multi_character":{str(multi_character).lower()},'
        '"scenes":[{"scene_number":1,"emoji":"single emoji","text_ar_tashkeel":"...","text_ar_plain":"...",'
        + ('"dialogue":[{"speaker":"narrator","name_ar":"الرَّاوِي","text_ar_tashkeel":"...","text_ar_plain":"..."}],' if multi_character else '')
        + '"glossary":[{"word_ar":"...","translations":{"en":"...","fr":"...","de":"...","es":"..."}}]},'
        '{"scene_number":2,"emoji":"single emoji","text_ar_tashkeel":"...","text_ar_plain":"...",'
        + ('"dialogue":[{"speaker":"grandpa","name_ar":"الجَدُّ","text_ar_tashkeel":"...","text_ar_plain":"..."}],' if multi_character else '')
        + '"glossary":[{"word_ar":"...","translations":{"en":"...","fr":"...","de":"...","es":"..."}}],'
        '"choices":[{"label_ar":"...","label_translations":{"en":"...","fr":"...","de":"...","es":"..."},'
        '"outcome_ar":"...","outcome_translations":{"en":"...","fr":"...","de":"...","es":"..."},"outcome_emoji":"✨"},'
        '{"label_ar":"...","label_translations":{"en":"...","fr":"...","de":"...","es":"..."},'
        '"outcome_ar":"...","outcome_translations":{"en":"...","fr":"...","de":"...","es":"..."},"outcome_emoji":"🌟"}]}],'
        '"questions":[{"question_ar":"...","question_translations":{"en":"...","fr":"...","de":"...","es":"..."},'
        '"options_ar":["...","...","..."],"correct_index":0}]}'
    )

    comp_map = {
        "cat": "a friendly, curious cat",
        "owl": "a wise little owl",
        "robot": "a cheerful helper robot",
        "grandma": "a loving grandmother",
        "grandpa": "a warm, wise grandfather",
    }
    comp_key = (companion or "").strip().lower()
    comp_clause = f" Include {comp_map[comp_key]} as the hero's companion." if comp_key in comp_map else ""

    moral_map = {
        "curiosity": "curiosity and love of learning",
        "kindness": "kindness and empathy",
        "courage": "gentle courage and confidence",
        "sharing": "sharing and teamwork",
        "honesty": "honesty and trustworthiness",
    }
    moral_key = (moral_value or "").strip().lower()
    moral_clause = f" Weave in a warm lesson about {moral_map[moral_key]}." if moral_key in moral_map else ""

    pnote = (parent_note or "").strip().replace("\n", " ")[:140]
    pnote_clause = (
        f" If safe and appropriate for children, gently include this special moment from the parent: {pnote}."
        if pnote
        else ""
    )

    is_sequel = "sequel" in pnote.lower() or "part 2" in pnote.lower()
    creative_seed_clause = ""
    if not is_sequel:
        setting_seeds = [
            "a sunlit botanical garden", "a cozy rooftop observatory", "a lively harbor market",
            "a snowy mountain cabin", "a bustling train station", "an old clockmaker's workshop",
            "a peaceful desert oasis", "a colorful lantern street", "a quiet seaside lighthouse",
            "a community treehouse library", "a sunny village bakery", "a glowing cave of crystals",
        ]
        twist_seeds = [
            "a tiny mysterious seed that grows quickly", "a message discovered inside a glass bottle",
            "a missing puzzle piece that leads on a hunt", "a surprise neighborhood festival",
            "helping a shy newcomer feel welcome", "a funny harmless mix-up that solves a problem",
            "a singing wind-up music box", "a friendly origami bird that guides the way",
            "finding an old family recipe or map", "a sudden rain shower that brings an unexpected gift",
        ]
        mood_seeds = [
            "a golden sunrise", "a gentle spring rain", "a crisp breezy afternoon",
            "a bright joyful morning", "a warm autumn sunset", "a sparkling clear night",
        ]
        creative_seed_clause = (
            f" Creative twist to keep this story fresh: set the adventure around {random.choice(setting_seeds)} "
            f"during {random.choice(mood_seeds)}, featuring {random.choice(twist_seeds)} "
            "(adapt naturally to the requested topic)."
        )

    avoid_list = [str(t).strip()[:60] for t in (avoid_titles or []) if str(t).strip()][:8]
    avoid_clause = (
        f" Do NOT repeat titles, main objects, settings, or plots similar to these recent stories: {', '.join(avoid_list)}."
        if avoid_list
        else ""
    )
    cliche_rule = (
        " Avoid overused cliches like 'a glowing compass', 'ancient stars', or starting with "
        "'in a quiet evening, [name] looked at the sky'."
    )

    system = [
        {
            "text": (
                "You are an award-winning children's author and Arabic educator. "
                "Create joyful, culturally warm, strictly child-safe stories in Modern Standard Arabic (Fusha). "
                "Return ONLY minified single-line raw JSON (no markdown fences, no pretty printing, no commentary). "
                "Use accurate Arabic diacritics (tashkeel) in text_ar_tashkeel and title_ar_tashkeel, "
                "double-checking Form II verbs and shadda placement (e.g. يُقَرِّرُ not يَقْرِرُ, يُفَكِّرُ, يُسَاعِدُ, يُعَلِّمُ), "
                "and clean undiacritized Arabic in text_ar_plain and title_ar_plain. "
                "Translate title, each glossary word (2 per scene), choices, and quiz question into en, fr, de, and es."
                + cast_rule
                + name_rule
                + comp_clause
                + moral_clause
                + pnote_clause
                + creative_seed_clause
                + avoid_clause
                + cliche_rule
                + f"\n{len_rule} {lang_rule}"
                + kb_block
                + "\n"
                + schema_instructions
            )
        }
    ]

    sub = (subtopic or "").strip()[:60]
    topic_label = f"{sub} in {topic}" if sub else topic
    rw = [str(w).strip()[:40] for w in (review_words or []) if str(w).strip()][:3]
    review_clause = (
        f" Naturally weave in these previously learned Arabic words if they fit: {', '.join(rw)}."
        if rw
        else ""
    )

    user_prompt = (
        f"Please write a friendly children's story starring {name} about {topic_label} "
        f"for age group {age_tier}.{review_clause}"
    )

    converse_kwargs = {
        "modelId": BEDROCK_MODEL_ID,
        "system": system,
        "messages": [{"role": "user", "content": [{"text": user_prompt}]}],
        "inferenceConfig": {"maxTokens": 8192, "temperature": 0.65},
    }
    if GUARDRAIL_ID:
        converse_kwargs["guardrailConfig"] = {
            "guardrailIdentifier": GUARDRAIL_ID,
            "guardrailVersion": GUARDRAIL_VERSION,
        }

    started = time.monotonic()
    resp = bedrock.converse(**converse_kwargs)
    raw_text = resp["output"]["message"]["content"][0]["text"]
    stop_reason = resp.get("stopReason")
    if not raw_text.strip():
        raise ValueError(f"Empty Bedrock response (stopReason={stop_reason})")
    try:
        story = _extract_json(raw_text)
    except json.JSONDecodeError as exc:
        print(f"Bedrock non-JSON (stopReason={stop_reason}): {raw_text[:400]!r}")
        raise ValueError(f"Invalid story JSON (stopReason={stop_reason}): {raw_text[:180]}") from exc
    elapsed = time.monotonic() - started
    if always_proofread or elapsed < 12.0:
        print(f"Running pass-2 proofread with {PROOFREAD_MODEL_ID} (pass1={elapsed:.1f}s, always={always_proofread})")
        story = _proofread_tashkeel_pass2(story)
    else:
        print(f"Skipping pass-2 proofread to stay under 30s gateway timeout (pass1={elapsed:.1f}s)")
        story["proofread"] = False
    # Deterministic Arabic & Latin hero name normalization
    ar_fixes = [
        (r"ي[\u064B-\u065F\u0670]*و[\u064B-\u065F\u0670]*م[\u064B-\u065F\u0670]*ن[\u064B-\u065F\u0670]*ا", "يُمْنَى"),
    ]
    if "آم" in name and "ن" in name:
        ar_fixes.append((r"[إأا][\u064B-\u065F\u0670]*م[\u064B-\u065F\u0670]*ن[\u064B-\u065F\u0670]*ة", "آمِنَة"))
    def _fix_ar(txt: str) -> str:
        for pat, rep in ar_fixes:
            txt = re.sub(pat, rep, txt)
        return txt
    def _fix_latin_tr(tr_dict):
        if not isinstance(tr_dict, dict) or not re.search(r"[A-Za-z]", raw_name):
            return
        if raw_name.lower() == "emna":
            for lk, lv in list(tr_dict.items()):
                if isinstance(lv, str):
                    tr_dict[lk] = re.sub(r"\bAmina\b", "Emna", lv)
    for k in ("title_ar_tashkeel", "title_ar_plain"):
        if isinstance(story.get(k), str):
            story[k] = _fix_ar(story[k])
    _fix_latin_tr(story.get("title_translations"))
    for sc in story.get("scenes", []):
        for k in ("text_ar_tashkeel", "text_ar_plain"):
            if isinstance(sc.get(k), str):
                sc[k] = _fix_ar(sc[k])
        _fix_latin_tr(sc.get("text_translations"))
        for ln in sc.get("dialogue", []):
            for k in ("text_ar_tashkeel", "text_ar_plain", "name_ar"):
                if isinstance(ln.get(k), str):
                    ln[k] = _fix_ar(ln[k])
    story = _sanitize_story_tashkeel(story)
    story_id = story_id_override or f"ai-{uuid.uuid4().hex[:8]}"
    story["story_id"] = story_id
    story["status"] = "ready"
    story["source"] = "bedrock"
    story["model"] = BEDROCK_MODEL_ID
    story["story_language"] = lang_key
    story["story_length"] = len_key
    if sub:
        story["subtopic"] = sub
    if child_id:
        story["child_id"] = str(child_id).strip()[:64]
    story["child_name"] = name
    if comp_key in comp_map:
        story["companion"] = comp_key
    if moral_key in moral_map:
        story["moral_value"] = moral_key
    story.setdefault("age_tier", age_tier)
    story.setdefault("topic", topic)
    story.setdefault("emoji", "📖")

    dynamodb.put_item(
        Item={
            "story_id": story_id,
            "owner_id": (owner_id or "anonymous")[:80],
            "created_at": int(time.time()),
            "age_tier": age_tier,
            "topic": topic,
            "payload": json.dumps(story, ensure_ascii=False),
        }
    )
    return story


CHARACTER_VOICES = {
    "narrator": ("Hala", "neural", "92%"),
    "mom":      ("Hala", "neural", "96%"),
    "child":    ("Hala", "neural", "106%"),
    "dad":      ("Zayd", "neural", "96%"),
    "grandpa":  ("Zayd", "neural", "82%"),
    "grandma":  ("Hala", "neural", "80%"),
}


TTS_MODES = {
    "letter":   ("82%", 100, 140, False),
    "syllable": ("78%", 110, 160, False),
    "word":     ("86%",  80, 120, False),
    "story":    ("90%",   0,   0, False),
    "bedtime":  ("82%",   0,   0, False),
}


def _apply_story_pauses(ssml_body: str) -> str:
    ssml_body = ssml_body.replace("،", '،<break time="180ms"/>')
    ssml_body = re.sub(r"([.؟!])(?=\s|$)", r'\1<break time="350ms"/>', ssml_body)
    return ssml_body


def _synthesize_cached_tts(text: str, voice_id: str = "Hala", character: str = "", mode: str = "story") -> dict:
    clean = (text or "").strip()[:2400]
    if not clean:
        return {"error": "Empty text"}

    allowed_voices = {
        "Hala": ("neural", "arb"),
        "Zayd": ("neural", "arb"),
        "Zeina": ("standard", "arb"),
    }

    mode_key = (mode or "story").strip().lower()
    if mode_key not in TTS_MODES:
        mode_key = "story"
    mode_rate, lead_ms, trail_ms, use_pauses = TTS_MODES[mode_key]

    char_key = (character or "").strip().lower()
    if char_key in CHARACTER_VOICES:
        voice, engine, rate = CHARACTER_VOICES[char_key]
        lang_code = "arb"
    else:
        voice = voice_id if voice_id in allowed_voices else "Hala"
        engine, lang_code = allowed_voices[voice]
        rate = mode_rate

    # Central TTS-only pronunciation overrides for words Polly Neural under-stresses or misreads.
    tts_overrides = {
        r"ج[\u064B-\u065F\u0670]*د[\u064B-\u065F\u0670]*ي(?![\u0621-\u064A])": "جَدْدِي",
        r"^نَجْمٌ$": "نَجْمُنْ",
        r"^شَمْسٌ$": "شَمْسُنْ",
        r"^أَسَدٌ$": "أَسَدُنْ",
        r"^قِصَصٌ$": "قِصَصُنْ",
    }
    tts_text = clean
    for pattern, repl in tts_overrides.items():
        tts_text = re.sub(pattern, repl, tts_text)

    # Escape XML special characters before wrapping in SSML for warmer storytelling pacing.
    ssml_body = (
        tts_text.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )
    if use_pauses:
        ssml_body = _apply_story_pauses(ssml_body)

    if lead_ms or trail_ms:
        ssml_text = (
            f'<speak><break time="{lead_ms}ms"/>'
            f'<prosody rate="{rate}">{ssml_body}</prosody>'
            f'<break time="{trail_ms}ms"/></speak>'
        )
    else:
        ssml_text = f'<speak><prosody rate="{rate}">{ssml_body}</prosody></speak>'

    digest = hashlib.sha256(
        f"{voice}:{engine}:{mode_key}:{rate}:{lead_ms}:{trail_ms}:{tts_text}".encode("utf-8")
    ).hexdigest()[:20]
    s3_key = f"audio/{digest}.mp3"
    marks_key = f"audio/{digest}.marks.json"

    def _generate_and_save_marks() -> list:
        if mode_key not in ("story", "bedtime"):
            return []
        try:
            sm = polly.synthesize_speech(
                Text=ssml_text,
                TextType="ssml",
                OutputFormat="json",
                SpeechMarkTypes=["word"],
                VoiceId=voice,
                Engine=engine,
                LanguageCode=lang_code,
            )
            raw_lines = sm["AudioStream"].read().decode("utf-8").splitlines()
            out = []
            for line in raw_lines:
                if line.strip():
                    item = json.loads(line)
                    val = str(item.get("value", ""))
                    if val and not val.strip().startswith("<"):
                        out.append({"time": item.get("time", 0), "value": val})
            s3.put_object(
                Bucket=BUCKET_NAME,
                Key=marks_key,
                Body=json.dumps(out, ensure_ascii=False).encode("utf-8"),
                ContentType="application/json; charset=utf-8",
                CacheControl="public, max-age=31536000, immutable",
            )
            return out
        except Exception as exc:
            print(f"Speech marks skipped: {exc}")
            return []

    def _load_marks() -> list:
        if mode_key not in ("story", "bedtime"):
            return []
        try:
            obj = s3.get_object(Bucket=BUCKET_NAME, Key=marks_key)
            raw = json.loads(obj["Body"].read().decode("utf-8"))
            return [m for m in raw if not str(m.get("value", "")).strip().startswith("<")]
        except Exception:
            return _generate_and_save_marks()

    try:
        s3.head_object(Bucket=BUCKET_NAME, Key=s3_key)
        return {
            "audio_url": f"/{s3_key}",
            "voice": voice,
            "engine": engine,
            "mode": mode_key,
            "rate": rate,
            "character": char_key or None,
            "marks": _load_marks(),
            "cached": True,
        }
    except ClientError:
        pass

    tts = polly.synthesize_speech(
        Text=ssml_text,
        TextType="ssml",
        OutputFormat="mp3",
        VoiceId=voice,
        Engine=engine,
        LanguageCode=lang_code,
    )
    audio_bytes = tts["AudioStream"].read()
    s3.put_object(
        Bucket=BUCKET_NAME,
        Key=s3_key,
        Body=audio_bytes,
        ContentType="audio/mpeg",
        CacheControl="public, max-age=31536000, immutable",
    )

    marks = _generate_and_save_marks()

    return {
        "audio_url": f"/{s3_key}",
        "voice": voice,
        "engine": engine,
        "mode": mode_key,
        "rate": rate,
        "character": char_key or None,
        "marks": marks,
        "cached": False,
    }


def lambda_handler(event, context):
    # Background async worker for full 2-pass story generation (Haiku 4.5 + Sonnet 4.6 proofread)
    if event.get("_async_generate"):
        job_id = str(event.get("job_id") or "")
        body = event.get("body") or {}
        owner_id = str(event.get("owner_id") or "")
        ent = event.get("ent") or {"plan": "free", "ai_stories_used": 0, "ai_month": _current_month(), "limits": PLAN_LIMITS["free"]}
        limit = int(ent.get("limits", {}).get("ai_stories_per_month", 2))
        try:
            story = _generate_story(
                body.get("child_name", "سَامِي"),
                body.get("age_tier", "explorer"),
                body.get("topic", "space"),
                bool(body.get("multi_character", False)),
                body.get("characters"),
                owner_id,
                body.get("story_language", "ar"),
                body.get("story_length", "short"),
                body.get("subtopic", ""),
                body.get("review_words"),
                body.get("companion", ""),
                body.get("moral_value", ""),
                body.get("parent_note", ""),
                body.get("child_id", ""),
                body.get("avoid_titles"),
                story_id_override=job_id,
                always_proofread=True,
            )
            if owner_id:
                _increment_ai_usage(owner_id, ent["ai_month"])
            story["plan"] = ent["plan"]
            story["ai_stories_used"] = int(ent["ai_stories_used"]) + 1
            story["ai_stories_limit"] = limit
            dynamodb.put_item(
                Item={
                    "story_id": job_id,
                    "owner_id": (owner_id or "anonymous")[:80],
                    "created_at": int(time.time()),
                    "age_tier": story.get("age_tier", "explorer"),
                    "topic": story.get("topic", "space"),
                    "payload": json.dumps(story, ensure_ascii=False),
                }
            )
        except Exception as exc:
            print(f"Async generate job {job_id} failed: {exc}")
            dynamodb.put_item(
                Item={
                    "story_id": job_id,
                    "owner_id": (owner_id or "anonymous")[:80],
                    "created_at": int(time.time()),
                    "age_tier": body.get("age_tier", "explorer"),
                    "topic": body.get("topic", "space"),
                    "payload": json.dumps({"story_id": job_id, "status": "error", "error": str(exc)}, ensure_ascii=False),
                }
            )
        return {"ok": True, "job_id": job_id}

    method = event.get("requestContext", {}).get("http", {}).get("method", "GET")
    path = event.get("rawPath", "")

    if method == "GET" and path.endswith("/api/health"):
        return _response(
            200,
            {
                "status": "ok",
                "app": "RawiNest",
                "mode": "serverless",
                "bedrock": True,
                "polly": True,
                "guardrail": bool(GUARDRAIL_ID),
                "model": BEDROCK_MODEL_ID,
            },
        )

    if method == "GET" and path.endswith("/api/stories"):
        qsp = event.get("queryStringParameters") or {}
        story_id = (qsp.get("id") or "").strip()[:80]
        if story_id:
            found = _get_story_by_id(story_id)
            if not found:
                return _response(404, {"error": "Story not found"})
            return _response(200, found)
        owner_id = (qsp.get("owner_id") or "").strip()[:80]
        return _response(200, _list_stories(owner_id))

    if method == "POST" and path.endswith("/api/generate"):
        try:
            body = json.loads(event.get("body") or "{}")
            owner_id = (body.get("owner_id") or "").strip()[:80]
            ent = _get_account_entitlements(owner_id)
            limit = ent["limits"]["ai_stories_per_month"]
            if owner_id and ent["ai_stories_used"] >= limit:
                return _response(
                    429,
                    {
                        "error": f"Monthly AI story limit reached ({ent['ai_stories_used']}/{limit} on {ent['plan'].upper()} plan). Upgrade to RawiNest Plus for more stories!",
                        "plan": ent["plan"],
                        "ai_stories_used": ent["ai_stories_used"],
                        "ai_stories_limit": limit,
                    },
                )
            job_id = f"ai-{uuid.uuid4().hex[:8]}"
            dynamodb.put_item(
                Item={
                    "story_id": job_id,
                    "owner_id": (owner_id or "anonymous")[:80],
                    "created_at": int(time.time()),
                    "age_tier": body.get("age_tier", "explorer"),
                    "topic": body.get("topic", "space"),
                    "payload": json.dumps({"story_id": job_id, "status": "generating"}, ensure_ascii=False),
                }
            )
            lambda_client = boto3.client("lambda")
            lambda_client.invoke(
                FunctionName=context.function_name,
                InvocationType="Event",
                Payload=json.dumps({
                    "_async_generate": True,
                    "job_id": job_id,
                    "body": body,
                    "owner_id": owner_id,
                    "ent": ent,
                }).encode("utf-8"),
            )
            return _response(
                202,
                {
                    "story_id": job_id,
                    "status": "generating",
                    "plan": ent["plan"],
                    "ai_stories_used": ent["ai_stories_used"],
                    "ai_stories_limit": limit,
                },
            )
        except Exception as exc:
            return _response(500, {"error": str(exc)})

    if method == "POST" and path.endswith("/api/tts"):
        try:
            body = json.loads(event.get("body") or "{}")
            result = _synthesize_cached_tts(
                body.get("text", ""),
                body.get("voice", "Hala"),
                body.get("character", ""),
                body.get("mode", "story"),
            )
            if "error" in result:
                return _response(400, result)
            return _response(200, result)
        except Exception as exc:
            return _response(500, {"error": str(exc)})

    if method == "GET" and path.endswith("/api/progress"):
        user_id = _get_jwt_user_id(event)
        if not user_id:
            return _response(401, {"error": "Unauthorized"})
        prog = _get_progress(user_id)
        ent = _get_account_entitlements(f"cognito:{user_id}")
        prog["plan"] = ent["plan"]
        prog["limits"] = ent["limits"]
        prog["ai_month"] = ent["ai_month"]
        prog["ai_stories_used"] = ent["ai_stories_used"]
        return _response(200, prog)

    if method == "PUT" and path.endswith("/api/progress"):
        user_id = _get_jwt_user_id(event)
        if not user_id:
            return _response(401, {"error": "Unauthorized"})
        try:
            body = json.loads(event.get("body") or "{}")
            return _response(200, _put_progress(user_id, body))
        except Exception as exc:
            return _response(400, {"error": str(exc)})

    if method == "GET" and path.endswith("/api/kb"):
        return _response(
            200,
            {
                "faq": _load_kb_doc("parent_faq.json", []),
                "topic_facts": _load_kb_doc("topic_facts.json", {}),
                "vocabulary_by_tier": _load_kb_doc("vocabulary_by_tier.json", {}),
                "tashkeel_rules": _load_kb_doc("tashkeel_rules.json", {}),
            },
        )

    if method == "POST" and path.endswith("/api/ask"):
        try:
            body = json.loads(event.get("body") or "{}")
            result = _answer_from_kb(body.get("question", ""), body.get("language", "en"))
            if "error" in result:
                return _response(400, result)
            return _response(200, result)
        except Exception as exc:
            return _response(500, {"error": str(exc)})

    # ---------- ADMIN CONSOLE API (JWT + ADMIN_EMAILS gated) ----------
    if path.startswith("/api/admin/"):
        is_adm, adm_email = _is_admin_event(event)
        if not adm_email:
            return _response(401, {"error": "Unauthorized — please sign in as admin."})
        if not is_adm:
            return _response(403, {"error": f"Forbidden — {adm_email} is not an admin."})

        if method == "GET" and path.endswith("/api/admin/overview"):
            try:
                prog_tbl = boto3.resource("dynamodb").Table(PROGRESS_TABLE_NAME)
                prog_items = _scan_all_items(prog_tbl) if PROGRESS_TABLE_NAME else []
                story_items = _scan_all_items(dynamodb)
                wl_items = []
                if WAITLIST_TABLE_NAME:
                    wl_tbl = boto3.resource("dynamodb").Table(WAITLIST_TABLE_NAME)
                    wl_items = _scan_all_items(wl_tbl)
                email_map = _get_cognito_email_map()

                plan_counts = {"free": 0, "plus": 0, "family": 0}
                tier_counts = {"sprout": 0, "explorer": 0, "navigator": 0}
                total_children = 0
                total_ai_used = 0
                total_stars = 0
                total_words = 0
                families = []
                for it in prog_items:
                    uid = str(it.get("user_id") or "")
                    if uid.startswith("_metrics:"):
                        continue
                    try:
                        p = json.loads(it.get("payload") or "{}")
                    except Exception:
                        p = {}
                    plan = str(p.get("plan") or "free").lower()
                    if plan not in plan_counts:
                        plan = "free"
                    plan_counts[plan] += 1
                    children = [c for c in (p.get("children") or []) if isinstance(c, dict) and str(c.get("name") or "").strip()]
                    total_children += len(children)
                    for c in children:
                        t = str(c.get("ageTier") or "explorer").lower()
                        tier_counts[t] = tier_counts.get(t, 0) + 1
                    ai_used = int(p.get("ai_stories_used") or 0)
                    total_ai_used += ai_used
                    stars = sum(int(c.get("stars") or 0) for c in children) if children else int(p.get("stars") or 0)
                    words = sum(len(c.get("words") or []) for c in children) if children else len(p.get("words") or [])
                    total_stars += stars
                    total_words += words
                    cm = email_map.get(uid, {})
                    families.append({
                        "user_id": uid,
                        "email": cm.get("email") or "",
                        "cognito_status": cm.get("status") or "",
                        "plan": plan,
                        "ai_stories_used": ai_used,
                        "ai_limit": int((PLAN_LIMITS.get(plan) or PLAN_LIMITS["free"]).get("ai_stories_per_month", 2)),
                        "children_count": len(children),
                        "children_names": [str(c.get("name") or "") for c in children],
                        "stars": stars,
                        "words": words,
                    })

                topic_counts = {}
                ai_stories_cnt = 0
                proofread_cnt = 0
                for st in story_items:
                    if st.get("source") == "bedrock":
                        ai_stories_cnt += 1
                        if st.get("proofread"):
                            proofread_cnt += 1
                        tp = str(st.get("topic") or "other").lower()
                        topic_counts[tp] = topic_counts.get(tp, 0) + 1

                classic_cnt = len(_load_seed_stories())
                waitlist = sorted(
                    [
                        {
                            "email": str(w.get("email") or ""),
                            "language": str(w.get("language") or "en"),
                            "child_age": str(w.get("child_age") or ""),
                            "created_at": int(w.get("created_at") or 0),
                        }
                        for w in wl_items
                    ],
                    key=lambda x: x["created_at"],
                    reverse=True,
                )
                return _response(200, {
                    "admin_email": adm_email,
                    "kpis": {
                        "total_families": len(families),
                        "total_cognito_users": len(email_map),
                        "total_children": total_children,
                        "ai_stories_total": ai_stories_cnt,
                        "ai_stories_proofread": proofread_cnt,
                        "classic_stories_total": classic_cnt,
                        "waitlist_total": len(waitlist),
                        "total_ai_used_month": total_ai_used,
                        "total_stars": total_stars,
                        "total_words": total_words,
                        "est_monthly_cost_usd": round(ai_stories_cnt * 0.032, 2),
                    },
                    "plan_counts": plan_counts,
                    "tier_counts": tier_counts,
                    "topic_counts": topic_counts,
                    "funnel": _get_funnel_totals(),
                    "families": sorted(families, key=lambda x: (x["ai_stories_used"], x["children_count"]), reverse=True),
                    "waitlist": waitlist,
                    "settings": {
                        "bedrock_model_id": BEDROCK_MODEL_ID,
                        "proofread_model_id": PROOFREAD_MODEL_ID,
                        "guardrail_id": GUARDRAIL_ID,
                        "guardrail_version": GUARDRAIL_VERSION,
                        "tts_story_rate": TTS_MODES.get("story", ("",))[0],
                        "tts_bedtime_rate": TTS_MODES.get("bedtime", ("",))[0],
                        "plan_limits": PLAN_LIMITS,
                        "admin_emails": sorted(ADMIN_EMAILS),
                    },
                })
            except Exception as exc:
                return _response(500, {"error": str(exc)})

        if method == "GET" and path.endswith("/api/admin/stories"):
            try:
                story_items = _scan_all_items(dynamodb)
                out = []
                for st in story_items:
                    if st.get("source") != "bedrock":
                        continue
                    out.append({
                        "story_id": str(st.get("story_id") or ""),
                        "title_ar": str(st.get("title_ar_tashkeel") or st.get("title_ar_plain") or ""),
                        "title_en": str((st.get("title_translations") or {}).get("en") or ""),
                        "child_name": str(st.get("child_name") or ""),
                        "topic": str(st.get("topic") or ""),
                        "age_tier": str(st.get("age_tier") or ""),
                        "model": str(st.get("model") or ""),
                        "proofread": bool(st.get("proofread")),
                        "status": str(st.get("status") or "ready"),
                        "scenes_count": len(st.get("scenes") or []),
                        "created_at": int(st.get("created_at") or 0),
                    })
                out.sort(key=lambda x: x["created_at"], reverse=True)
                return _response(200, {"stories": out[:120], "total": len(out)})
            except Exception as exc:
                return _response(500, {"error": str(exc)})

        if method == "PUT" and path.endswith("/api/admin/user"):
            try:
                body = json.loads(event.get("body") or "{}")
                target_uid = str(body.get("user_id") or "").strip()
                if not target_uid:
                    return _response(400, {"error": "user_id required"})
                prog_tbl = boto3.resource("dynamodb").Table(PROGRESS_TABLE_NAME)
                resp = prog_tbl.get_item(Key={"user_id": target_uid})
                item = resp.get("Item") or {}
                p = json.loads(item.get("payload") or "{}")
                new_plan = str(body.get("plan") or "").strip().lower()
                if new_plan in PLAN_LIMITS:
                    p["plan"] = new_plan
                    p["limits"] = PLAN_LIMITS[new_plan]
                if body.get("reset_quota"):
                    p["ai_stories_used"] = 0
                prog_tbl.put_item(
                    Item={"user_id": target_uid, "payload": json.dumps(p, ensure_ascii=False), "updated_at": int(time.time())}
                )
                return _response(200, {"ok": True, "user_id": target_uid, "plan": p.get("plan", "free"), "ai_stories_used": p.get("ai_stories_used", 0)})
            except Exception as exc:
                return _response(500, {"error": str(exc)})

        if method == "DELETE" and path.endswith("/api/admin/story"):
            try:
                qs = event.get("queryStringParameters") or {}
                sid = str(qs.get("id") or "").strip()
                if not sid:
                    return _response(400, {"error": "id query param required"})
                dynamodb.delete_item(Key={"story_id": sid})
                return _response(200, {"ok": True, "deleted": sid})
            except Exception as exc:
                return _response(500, {"error": str(exc)})

        return _response(404, {"error": f"Admin route not found: {method} {path}"})

    if method == "POST" and path.endswith("/api/event"):
        try:
            body = json.loads(event.get("body") or "{}")
            ev_name = str(body.get("event") or "").strip().lower()
            if ev_name not in ALLOWED_FUNNEL_EVENTS:
                return _response(400, {"error": "Unsupported event name."})
            _record_funnel_event(ev_name)
            return _response(200, {"ok": True, "event": ev_name})
        except Exception as exc:
            return _response(500, {"error": str(exc)})

    if method == "POST" and path.endswith("/api/waitlist"):
        try:
            body = json.loads(event.get("body") or "{}")
            email = (body.get("email") or "").strip().lower()
            if not email or "@" not in email or len(email) > 160:
                return _response(400, {"error": "Please enter a valid email address."})
            if not WAITLIST_TABLE_NAME:
                return _response(500, {"error": "Waitlist table not configured."})
            wl_table = boto3.resource("dynamodb").Table(WAITLIST_TABLE_NAME)
            wl_table.put_item(
                Item={
                    "email": email,
                    "language": (body.get("language") or "en")[:8],
                    "child_age": str(body.get("child_age") or "")[:20],
                    "created_at": int(time.time()),
                }
            )
            return _response(201, {"status": "joined", "email": email})
        except Exception as exc:
            return _response(500, {"error": str(exc)})

    return _response(404, {"error": f"Route not found: {method} {path}"})
