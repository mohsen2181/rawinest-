TIER_RULES = {
    "sprout": "Ages 2-5: 3-5 scenes, 1 very short simple sentence per scene, everyday words.",
    "explorer": "Ages 6-9: 6-8 scenes, 2-3 engaging sentences per scene, gentle moral or fun fact.",
    "navigator": "Ages 10-14: 8-10 scenes, 3-5 richer sentences per scene, engaging plot (mystery, science, history, sports).",
}


def build_story_prompt(age_tier: str, topic: str, child_name: str | None = None) -> tuple[str, str]:
    """Returns (system_prompt, user_prompt) instructing Bedrock to emit strict JSON."""
    tier_rule = TIER_RULES.get(age_tier, TIER_RULES["explorer"])
    hero_instruction = f"Make '{child_name}' the friendly main character." if child_name else "Create a relatable Arabic main character."

    system_prompt = (
        "You are an award-winning children's author and Arabic language educator. "
        "Write warm, joyful, strictly child-safe stories in Modern Standard Arabic (Fusha). "
        "Return ONLY valid JSON with no markdown fences and no extra text. "
        "Include accurate Arabic tashkeel in text_ar_tashkeel and clean text in text_ar_plain. "
        "For each scene, provide 3-5 glossary words translated into en, fr, de, and es."
    )

    user_prompt = f"""Create an Arabic story with these settings:
- Age tier: {age_tier} ({tier_rule})
- Topic: {topic}
- Hero: {hero_instruction}

Output strict JSON with this exact shape:
{{
  "title_ar_tashkeel": "...",
  "title_ar_plain": "...",
  "title_translations": {{"en": "...", "fr": "...", "de": "...", "es": "..."}},
  "age_tier": "{age_tier}",
  "topic": "{topic}",
  "scenes": [
    {{
      "scene_number": 1,
      "text_ar_tashkeel": "...",
      "text_ar_plain": "...",
      "illustration_prompt": "Warm watercolor storybook illustration, no text",
      "glossary": [
        {{
          "word_ar": "...",
          "lemma": "...",
          "translations": {{"en": "...", "fr": "...", "de": "...", "es": "..."}}
        }}
      ]
    }}
  ],
  "questions": [
    {{
      "question_ar": "...",
      "question_translations": {{"en": "...", "fr": "...", "de": "...", "es": "..."}},
      "options_ar": ["...", "...", "..."],
      "correct_index": 0
    }}
  ]
}}"""
    return system_prompt, user_prompt
