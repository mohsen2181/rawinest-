"""
RawiNest MVP — Serverless API Lambda (Python 3.12, boto3 built-in).

Routes (via API Gateway HTTP API + CloudFront /api/*):
  - GET  /api/health
  - GET  /api/stories
  - POST /api/generate   (live Amazon Bedrock Converse API + Guardrail -> saved to DynamoDB)
  - POST /api/tts        (Amazon Polly Arabic TTS cached in S3 -> served via CloudFront /audio/*)
"""

import hashlib
import json
import os
import re
import time
import uuid
from pathlib import Path

import boto3
from botocore.exceptions import ClientError

TABLE_NAME = os.environ["TABLE_NAME"]
BUCKET_NAME = os.environ["BUCKET_NAME"]
BEDROCK_MODEL_ID = os.environ.get(
    "BEDROCK_MODEL_ID", "us.anthropic.claude-haiku-4-5-20251001-v1:0"
)
GUARDRAIL_ID = os.environ.get("GUARDRAIL_ID", "")
GUARDRAIL_VERSION = os.environ.get("GUARDRAIL_VERSION", "DRAFT")

dynamodb = boto3.resource("dynamodb").Table(TABLE_NAME)
bedrock = boto3.client("bedrock-runtime")
polly = boto3.client("polly")
s3 = boto3.client("s3")

TIER_RULES = {
    "sprout": "Ages 2-5: 3 scenes, 1 very short simple sentence per scene, everyday words, warm tone.",
    "explorer": "Ages 6-9: 3 scenes, 1-2 engaging sentences per scene, fun fact or gentle moral.",
    "navigator": "Ages 10-14: 3 scenes, 2 richer sentences per scene, engaging plot (mystery, science, heritage, sports).",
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


def _list_stories() -> list:
    generated = []
    try:
        resp = dynamodb.scan(Limit=30)
        items = resp.get("Items", [])
        items.sort(key=lambda x: x.get("created_at", 0), reverse=True)
        for item in items:
            if "payload" in item:
                generated.append(json.loads(item["payload"]))
    except Exception:
        pass
    return generated + _load_seed_stories()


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


def _generate_story(
    child_name: str,
    age_tier: str,
    topic: str,
    multi_character: bool = False,
    characters: list | None = None,
) -> dict:
    name = (child_name or "سَامِي").strip()[:40]
    tier_rule = TIER_RULES.get(age_tier, TIER_RULES["explorer"])

    valid_cast = ["grandpa", "grandma", "dad", "mom", "child"]
    selected = [c for c in (characters or valid_cast) if c in valid_cast] or valid_cast
    cast_names = ", ".join(["narrator"] + selected)

    cast_rule = (
        f" Include this exact cast: {cast_names}. "
        "For EACH scene, include a 'dialogue' array of 2-3 short spoken lines with keys "
        f"{{speaker (one of: {cast_names}), name_ar, text_ar_tashkeel, text_ar_plain}}. "
        if multi_character
        else ""
    )

    system = [
        {
            "text": (
                "You are an award-winning children's author and Arabic educator. "
                "Create joyful, culturally warm, strictly child-safe stories in Modern Standard Arabic (Fusha). "
                "Return ONLY valid raw JSON with no markdown fences and no extra commentary. "
                "Use accurate Arabic diacritics (tashkeel) in text_ar_tashkeel and title_ar_tashkeel, "
                "double-checking Form II verbs and shadda placement (e.g. يُقَرِّرُ not يَقْرِرُ, يُفَكِّرُ, يُسَاعِدُ, يُعَلِّمُ), "
                "and clean undiacritized Arabic in text_ar_plain and title_ar_plain. "
                "Translate title, each glossary word (2-3 per scene), choices, and quiz question into en, fr, de, and es."
                + cast_rule
            )
        }
    ]

    user_prompt = (
        f"Create a story starring '{name}' for age tier '{age_tier}' ({tier_rule}) about '{topic}'. "
        "Include 1 interactive choice inside scene 2. "
        "Output ONLY JSON with this exact schema:\n"
        '{"title_ar_tashkeel":"...","title_ar_plain":"...","emoji":"single emoji",'
        '"title_translations":{"en":"...","fr":"...","de":"...","es":"..."},'
        f'"age_tier":"{age_tier}","topic":"{topic}","multi_character":{str(multi_character).lower()},'
        '"scenes":[{"scene_number":1,"emoji":"single emoji","text_ar_tashkeel":"...","text_ar_plain":"...",'
        '"dialogue":[{"speaker":"narrator","name_ar":"الرَّاوِي","text_ar_tashkeel":"...","text_ar_plain":"..."}],'
        '"glossary":[{"word_ar":"...","translations":{"en":"...","fr":"...","de":"...","es":"..."}}]},'
        '{"scene_number":2,"emoji":"single emoji","text_ar_tashkeel":"...","text_ar_plain":"...",'
        '"dialogue":[{"speaker":"grandpa","name_ar":"الجَدُّ","text_ar_tashkeel":"...","text_ar_plain":"..."}],'
        '"glossary":[{"word_ar":"...","translations":{"en":"...","fr":"...","de":"...","es":"..."}}],'
        '"choices":[{"label_ar":"...","label_translations":{"en":"...","fr":"...","de":"...","es":"..."},'
        '"outcome_ar":"...","outcome_translations":{"en":"...","fr":"...","de":"...","es":"..."},"outcome_emoji":"✨"},'
        '{"label_ar":"...","label_translations":{"en":"...","fr":"...","de":"...","es":"..."},'
        '"outcome_ar":"...","outcome_translations":{"en":"...","fr":"...","de":"...","es":"..."},"outcome_emoji":"🌟"}]}],'
        '"questions":[{"question_ar":"...","question_translations":{"en":"...","fr":"...","de":"...","es":"..."},'
        '"options_ar":["...","...","..."],"correct_index":0}]}'
    )

    converse_kwargs = {
        "modelId": BEDROCK_MODEL_ID,
        "system": system,
        "messages": [{"role": "user", "content": [{"text": user_prompt}]}],
        "inferenceConfig": {"maxTokens": 4096, "temperature": 0.7},
    }
    if GUARDRAIL_ID:
        converse_kwargs["guardrailConfig"] = {
            "guardrailIdentifier": GUARDRAIL_ID,
            "guardrailVersion": GUARDRAIL_VERSION,
        }

    resp = bedrock.converse(**converse_kwargs)
    raw_text = resp["output"]["message"]["content"][0]["text"]
    story = _sanitize_story_tashkeel(_extract_json(raw_text))
    story_id = f"ai-{uuid.uuid4().hex[:8]}"
    story["story_id"] = story_id
    story["source"] = "bedrock"
    story["model"] = BEDROCK_MODEL_ID
    story.setdefault("age_tier", age_tier)
    story.setdefault("topic", topic)
    story.setdefault("emoji", "📖")

    dynamodb.put_item(
        Item={
            "story_id": story_id,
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
    "child":    ("Zeina", "standard", "105%"),
    "dad":      ("Zayd", "neural", "96%"),
    "grandpa":  ("Zayd", "neural", "82%"),
    "grandma":  ("Hala", "neural", "80%"),
}


def _synthesize_cached_tts(text: str, voice_id: str = "Hala", character: str = "") -> dict:
    clean = (text or "").strip()[:500]
    if not clean:
        return {"error": "Empty text"}

    allowed_voices = {
        "Hala": ("neural", "arb"),
        "Zayd": ("neural", "arb"),
        "Zeina": ("standard", "arb"),
    }

    char_key = (character or "").strip().lower()
    if char_key in CHARACTER_VOICES:
        voice, engine, rate = CHARACTER_VOICES[char_key]
        lang_code = "arb"
    else:
        voice = voice_id if voice_id in allowed_voices else "Hala"
        engine, lang_code = allowed_voices[voice]
        rate = "92%"

    # Escape XML special characters before wrapping in SSML for warmer storytelling pacing.
    ssml_body = (
        clean.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )
    ssml_text = f'<speak><prosody rate="{rate}">{ssml_body}</prosody></speak>'

    digest = hashlib.sha256(f"{voice}:{engine}:{rate}:{clean}".encode("utf-8")).hexdigest()[:20]
    s3_key = f"audio/{digest}.mp3"

    try:
        s3.head_object(Bucket=BUCKET_NAME, Key=s3_key)
        return {
            "audio_url": f"/{s3_key}",
            "voice": voice,
            "engine": engine,
            "character": char_key or None,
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
    return {
        "audio_url": f"/{s3_key}",
        "voice": voice,
        "engine": engine,
        "character": char_key or None,
        "cached": False,
    }


def lambda_handler(event, _context):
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
        return _response(200, _list_stories())

    if method == "POST" and path.endswith("/api/generate"):
        try:
            body = json.loads(event.get("body") or "{}")
            story = _generate_story(
                body.get("child_name", "سَامِي"),
                body.get("age_tier", "explorer"),
                body.get("topic", "space"),
                bool(body.get("multi_character", False)),
                body.get("characters"),
            )
            return _response(201, story)
        except Exception as exc:
            return _response(500, {"error": str(exc)})

    if method == "POST" and path.endswith("/api/tts"):
        try:
            body = json.loads(event.get("body") or "{}")
            result = _synthesize_cached_tts(
                body.get("text", ""),
                body.get("voice", "Hala"),
                body.get("character", ""),
            )
            if "error" in result:
                return _response(400, result)
            return _response(200, result)
        except Exception as exc:
            return _response(500, {"error": str(exc)})

    return _response(404, {"error": f"Route not found: {method} {path}"})
