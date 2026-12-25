"""
RawiNest — Local MVP Server (zero external pip dependencies required).

Serves the mobile-first Arabic storytelling PWA from ./static and exposes:
  - GET  /api/health       -> server & Bedrock mode status
  - GET  /api/stories      -> curated + generated story library
  - POST /api/generate     -> personalized story generator via Amazon Bedrock Converse API
                              (falls back gracefully to a local template if unavailable)
"""

import json
import os
import re
import subprocess
import uuid
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
STORIES_FILE = BASE_DIR / "stories.json"
GENERATED_FILE = BASE_DIR / "generated_stories.json"

USE_BEDROCK = os.environ.get("USE_BEDROCK", "true").lower() == "true"
AWS_REGION = os.environ.get("AWS_REGION", "us-east-1")
BEDROCK_MODEL_ID = os.environ.get(
    "BEDROCK_MODEL_ID", "us.anthropic.claude-haiku-4-5-20251001-v1:0"
)

TIER_RULES = {
    "sprout": "Ages 2-5: 3 scenes, 1 very short simple sentence per scene, everyday words, warm tone.",
    "explorer": "Ages 6-9: 3 scenes, 1-2 engaging sentences per scene, fun fact or gentle moral.",
    "navigator": "Ages 10-14: 3 scenes, 2 richer sentences per scene, engaging plot (mystery, science, heritage, sports).",
}


def load_stories() -> list:
    stories = []
    if GENERATED_FILE.exists():
        try:
            stories.extend(json.loads(GENERATED_FILE.read_text(encoding="utf-8")))
        except Exception:
            pass
    stories.extend(json.loads(STORIES_FILE.read_text(encoding="utf-8")))
    return stories


def save_generated_story(story: dict):
    existing = []
    if GENERATED_FILE.exists():
        try:
            existing = json.loads(GENERATED_FILE.read_text(encoding="utf-8"))
        except Exception:
            existing = []
    existing.insert(0, story)
    GENERATED_FILE.write_text(
        json.dumps(existing[:25], ensure_ascii=False, indent=2), encoding="utf-8"
    )


def _extract_json(raw_text: str) -> dict:
    cleaned = raw_text.strip()
    cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
    cleaned = re.sub(r"\s*```$", "", cleaned)
    return json.loads(cleaned)


def generate_local_story(child_name: str, age_tier: str, topic: str) -> dict:
    name = (child_name or "سَامِي").strip()
    topic_map = {
        "space": {"ar": "الفَضَاء", "en": "Space", "fr": "l'espace", "de": "den Weltraum", "es": "el espacio", "emoji": "🚀"},
        "animals": {"ar": "الحَيَوَانَات", "en": "Animals", "fr": "les animaux", "de": "Tiere", "es": "los animales", "emoji": "🦁"},
        "football": {"ar": "كُرَة القَدَم", "en": "Football", "fr": "le football", "de": "Fußball", "es": "el fútbol", "emoji": "⚽"},
        "science": {"ar": "العُلُوم", "en": "Science", "fr": "la science", "de": "Wissenschaft", "es": "la ciencia", "emoji": "🔬"},
    }
    t = topic_map.get(topic, topic_map["space"])
    return {
        "story_id": f"custom-{uuid.uuid4().hex[:8]}",
        "age_tier": age_tier,
        "topic": topic,
        "emoji": t["emoji"],
        "source": "local-template",
        "title_ar_tashkeel": f"مُغَامَرَةُ {name} فِي {t['ar']}",
        "title_ar_plain": f"مغامرة {name} في {t['ar']}",
        "title_translations": {
            "en": f"{name}'s Adventure in {t['en']}",
            "fr": f"L'aventure de {name} dans {t['fr']}",
            "de": f"{name}s Abenteuer: {t['de']}",
            "es": f"La aventura de {name} en {t['es']}",
        },
        "scenes": [
            {
                "scene_number": 1,
                "emoji": t["emoji"],
                "text_ar_tashkeel": f"فِي صَبَاحٍ جَمِيلٍ، بَدَأَ {name} رِحْلَةً جَدِيدَةً لِاسْتِكْشَافِ {t['ar']}.",
                "text_ar_plain": f"في صباح جميل، بدأ {name} رحلة جديدة لاستكشاف {t['ar']}.",
                "glossary": [
                    {"word_ar": "صَبَاحٍ", "translations": {"en": "morning", "fr": "matin", "de": "Morgen", "es": "mañana"}},
                    {"word_ar": "رِحْلَةً", "translations": {"en": "journey", "fr": "voyage", "de": "Reise", "es": "viaje"}},
                ],
            },
            {
                "scene_number": 2,
                "emoji": "✨",
                "text_ar_tashkeel": f"تَعَلَّمَ {name} كَلِمَاتٍ عَرَبِيَّةً جَدِيدَةً وَكَانَ فَرِحًا جِدًّا!",
                "text_ar_plain": f"تعلم {name} كلمات عربية جديدة وكان فرحا جدا!",
                "glossary": [
                    {"word_ar": "كَلِمَاتٍ", "translations": {"en": "words", "fr": "mots", "de": "Wörter", "es": "palabras"}},
                    {"word_ar": "فَرِحًا", "translations": {"en": "happy", "fr": "heureux", "de": "glücklich", "es": "feliz"}},
                ],
            },
        ],
        "questions": [
            {
                "question_ar": f"كَيْفَ كَانَ شُعُورُ {name} فِي نِهَايَةِ القِصَّةِ؟",
                "question_translations": {
                    "en": f"How did {name} feel at the end?",
                    "fr": f"Comment {name} se sentait-il à la fin ?",
                    "de": f"Wie fühlte sich {name} am Ende?",
                    "es": f"¿Cómo se sintió {name} al final?",
                },
                "options_ar": ["فَرِحًا جِدًّا", "حَزِينًا", "غَاضِبًا"],
                "correct_index": 0,
            }
        ],
    }


def generate_bedrock_story(child_name: str, age_tier: str, topic: str) -> dict:
    name = (child_name or "سَامِي").strip()
    tier_rule = TIER_RULES.get(age_tier, TIER_RULES["explorer"])

    system_prompt = [
        {
            "text": (
                "You are an award-winning children's author and Arabic educator. "
                "Create joyful, culturally warm, strictly child-safe stories in Modern Standard Arabic (Fusha). "
                "Return ONLY valid raw JSON with no markdown fences and no extra commentary. "
                "Use accurate Arabic diacritics (tashkeel) in text_ar_tashkeel and title_ar_tashkeel, "
                "and clean undiacritized Arabic in text_ar_plain and title_ar_plain. "
                "Translate title, each glossary word (2-3 per scene), and quiz question into en, fr, de, and es."
            )
        }
    ]

    user_prompt = (
        f"Create a story starring '{name}' for age tier '{age_tier}' ({tier_rule}) about '{topic}'. "
        "Output ONLY JSON with this exact schema:\n"
        '{"title_ar_tashkeel":"...","title_ar_plain":"...","emoji":"single emoji",'
        '"title_translations":{"en":"...","fr":"...","de":"...","es":"..."},'
        f'"age_tier":"{age_tier}","topic":"{topic}",'
        '"scenes":[{"scene_number":1,"emoji":"single emoji","text_ar_tashkeel":"...","text_ar_plain":"...",'
        '"glossary":[{"word_ar":"...","translations":{"en":"...","fr":"...","de":"...","es":"..."}}]}],'
        '"questions":[{"question_ar":"...","question_translations":{"en":"...","fr":"...","de":"...","es":"..."},'
        '"options_ar":["...","...","..."],"correct_index":0}]}'
    )

    messages = [{"role": "user", "content": [{"text": user_prompt}]}]
    inference_config = {"maxTokens": 4096, "temperature": 0.7}

    proc = subprocess.run(
        [
            "aws",
            "bedrock-runtime",
            "converse",
            "--region",
            AWS_REGION,
            "--model-id",
            BEDROCK_MODEL_ID,
            "--system",
            json.dumps(system_prompt, ensure_ascii=False),
            "--messages",
            json.dumps(messages, ensure_ascii=False),
            "--inference-config",
            json.dumps(inference_config),
            "--query",
            "output.message.content[0].text",
            "--output",
            "text",
        ],
        capture_output=True,
        text=True,
        timeout=60,
        check=True,
    )

    story = _extract_json(proc.stdout)
    story["story_id"] = f"ai-{uuid.uuid4().hex[:8]}"
    story["source"] = "bedrock"
    story["model"] = BEDROCK_MODEL_ID
    story.setdefault("age_tier", age_tier)
    story.setdefault("topic", topic)
    story.setdefault("emoji", "📖")
    return story


class RawiNestHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(STATIC_DIR), **kwargs)

    def _send_json(self, code: int, payload):
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        if self.path.startswith("/api/stories"):
            return self._send_json(200, load_stories())
        if self.path.startswith("/api/health"):
            return self._send_json(
                200,
                {
                    "status": "ok",
                    "app": "RawiNest",
                    "bedrock": USE_BEDROCK,
                    "model": BEDROCK_MODEL_ID if USE_BEDROCK else None,
                    "region": AWS_REGION,
                },
            )
        return super().do_GET()

    def do_POST(self):
        if self.path == "/api/generate":
            length = int(self.headers.get("Content-Length", "0"))
            body = json.loads(self.rfile.read(length).decode("utf-8") or "{}")
            child_name = body.get("child_name", "سَامِي")
            age_tier = body.get("age_tier", "explorer")
            topic = body.get("topic", "space")

            try:
                story = (
                    generate_bedrock_story(child_name, age_tier, topic)
                    if USE_BEDROCK
                    else generate_local_story(child_name, age_tier, topic)
                )
            except Exception as exc:
                story = generate_local_story(child_name, age_tier, topic)
                story["warning"] = f"Bedrock unavailable, used local fallback: {exc}"

            save_generated_story(story)
            return self._send_json(201, story)
        return self._send_json(404, {"error": "Not found"})


def main():
    port = int(os.environ.get("PORT", "8080"))
    server = ThreadingHTTPServer(("0.0.0.0", port), RawiNestHandler)
    print(f"RawiNest MVP running on http://0.0.0.0:{port} (Bedrock={USE_BEDROCK}, model={BEDROCK_MODEL_ID})")
    server.serve_forever()


if __name__ == "__main__":
    main()
