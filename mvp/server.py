"""
Hikaya Kids — Local MVP Server (zero external dependencies required).

Serves the mobile-first Arabic storytelling PWA from ./static and exposes:
  - GET  /api/stories      -> curated story library (Sprout 2-5, Explorer 6-9, Navigator 10-14)
  - POST /api/generate     -> personalized story generator (uses Bedrock if USE_BEDROCK=true,
                              otherwise uses instant local template fallback)
"""

import json
import os
import uuid
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
STORIES_FILE = BASE_DIR / "stories.json"
USE_BEDROCK = os.environ.get("USE_BEDROCK", "false").lower() == "true"
BEDROCK_MODEL_ID = os.environ.get("BEDROCK_MODEL_ID", "anthropic.claude-3-5-sonnet-20240620-v1:0")


def load_stories():
    with open(STORIES_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


def generate_local_story(child_name: str, age_tier: str, topic: str) -> dict:
    name = (child_name or "سَامِي").strip()
    topic_map = {
        "space": {
            "ar": "الفَضَاء",
            "en": "Space",
            "fr": "l'espace",
            "de": "den Weltraum",
            "es": "el espacio",
            "emoji": "🚀",
        },
        "animals": {
            "ar": "الحَيَوَانَات",
            "en": "Animals",
            "fr": "les animaux",
            "de": "Tiere",
            "es": "los animales",
            "emoji": "🦁",
        },
        "football": {
            "ar": "كُرَة القَدَم",
            "en": "Football",
            "fr": "le football",
            "de": "Fußball",
            "es": "el fútbol",
            "emoji": "⚽",
        },
        "science": {
            "ar": "العُلُوم",
            "en": "Science",
            "fr": "la science",
            "de": "Wissenschaft",
            "es": "la ciencia",
            "emoji": "🔬",
        },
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
                    {"word_ar": "جَمِيلٍ", "translations": {"en": "beautiful", "fr": "beau", "de": "schön", "es": "hermoso"}},
                ],
            },
            {
                "scene_number": 2,
                "emoji": "✨",
                "text_ar_tashkeel": f"تَعَلَّمَ {name} كَلِمَاتٍ عَرَبِيَّةً جَدِيدَةً وَكَانَ فَرِحًا جِدًّا بِمَا اكْتَشَفَهُ!",
                "text_ar_plain": f"تعلم {name} كلمات عربية جديدة وكان فرحا جدا بما اكتشفه!",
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
                    "en": f"How did {name} feel at the end of the story?",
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
    import boto3  # Imported lazily so local mode stays zero-dependency

    client = boto3.client("bedrock-runtime")
    prompt = (
        f"Create a child-safe Arabic story (Fusha) for age tier '{age_tier}' about '{topic}' "
        f"starring '{child_name or 'سَامِي'}'. Return ONLY valid JSON matching keys: "
        "title_ar_tashkeel, title_ar_plain, title_translations (en,fr,de,es), age_tier, topic, "
        "scenes (scene_number, emoji, text_ar_tashkeel, text_ar_plain, glossary[{word_ar,translations}]), "
        "questions ([{question_ar,question_translations,options_ar,correct_index}])."
    )
    resp = client.invoke_model(
        modelId=BEDROCK_MODEL_ID,
        body=json.dumps({
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": 2500,
            "messages": [{"role": "user", "content": prompt}],
        }),
    )
    data = json.loads(resp["body"].read())
    story = json.loads(data["content"][0]["text"])
    story["story_id"] = f"ai-{uuid.uuid4().hex[:8]}"
    story["source"] = "bedrock"
    story.setdefault("emoji", "📖")
    return story


class HikayaHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(STATIC_DIR), **kwargs)

    def _send_json(self, code: int, payload: dict | list):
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
            return self._send_json(200, {"status": "ok", "bedrock": USE_BEDROCK})
        return super().do_GET()

    def do_POST(self):
        if self.path == "/api/generate":
            length = int(self.headers.get("Content-Length", "0"))
            body = json.loads(self.rfile.read(length).decode("utf-8") or "{}")
            child_name = body.get("child_name", "سَامِي")
            age_tier = body.get("age_tier", "explorer")
            topic = body.get("topic", "space")

            try:
                if USE_BEDROCK:
                    story = generate_bedrock_story(child_name, age_tier, topic)
                else:
                    story = generate_local_story(child_name, age_tier, topic)
                return self._send_json(201, story)
            except Exception as exc:
                fallback = generate_local_story(child_name, age_tier, topic)
                fallback["warning"] = f"Bedrock unavailable, used local fallback: {exc}"
                return self._send_json(201, fallback)
        return self._send_json(404, {"error": "Not found"})


def main():
    port = int(os.environ.get("PORT", "8080"))
    server = ThreadingHTTPServer(("0.0.0.0", port), HikayaHandler)
    print(f"Hikaya Kids MVP running on http://0.0.0.0:{port} (Bedrock={USE_BEDROCK})")
    server.serve_forever()


if __name__ == "__main__":
    main()
