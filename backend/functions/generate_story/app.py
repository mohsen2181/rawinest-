import json
import os
import uuid
from datetime import datetime, timezone

import boto3
from prompts import build_story_prompt

TABLE_NAME = os.environ["TABLE_NAME"]
BUCKET_NAME = os.environ["BUCKET_NAME"]
BEDROCK_MODEL_ID = os.environ["BEDROCK_MODEL_ID"]

dynamodb = boto3.resource("dynamodb").Table(TABLE_NAME)
s3 = boto3.client("s3")
bedrock = boto3.client("bedrock-runtime")
polly = boto3.client("polly")


def _synthesize_scene_audio(story_id: str, scene_num: int, text_ar: str) -> str:
    """Synthesizes Arabic narration via Amazon Polly and uploads MP3 to S3."""
    response = polly.synthesize_speech(
        Text=text_ar,
        OutputFormat="mp3",
        VoiceId="Zeina",
        LanguageCode="arb",
    )
    key = f"stories/{story_id}/audio/scene_{scene_num}.mp3"
    s3.put_object(
        Bucket=BUCKET_NAME,
        Key=key,
        Body=response["AudioStream"].read(),
        ContentType="audio/mpeg",
    )
    return key


def lambda_handler(event, _context):
    body = json.loads(event.get("body") or "{}")
    age_tier = body.get("age_tier", "explorer")
    topic = body.get("topic", "space")
    child_name = body.get("child_name")

    system_prompt, user_prompt = build_story_prompt(age_tier, topic, child_name)

    bedrock_resp = bedrock.invoke_model(
        modelId=BEDROCK_MODEL_ID,
        body=json.dumps({
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": 3000,
            "system": system_prompt,
            "messages": [{"role": "user", "content": user_prompt}],
        }),
    )
    payload = json.loads(bedrock_resp["body"].read())
    story_json = json.loads(payload["content"][0]["text"])

    story_id = str(uuid.uuid4())
    story_json["story_id"] = story_id

    for scene in story_json.get("scenes", []):
        scene_num = scene["scene_number"]
        scene["audio_s3_key"] = _synthesize_scene_audio(
            story_id, scene_num, scene["text_ar_plain"]
        )

    s3_key = f"stories/{story_id}/story.json"
    s3.put_object(
        Bucket=BUCKET_NAME,
        Key=s3_key,
        Body=json.dumps(story_json, ensure_ascii=False).encode("utf-8"),
        ContentType="application/json; charset=utf-8",
    )

    now = datetime.now(timezone.utc).isoformat()
    dynamodb.put_item(
        Item={
            "PK": f"STORY#{story_id}",
            "SK": "META",
            "GSI1PK": f"TIER#{age_tier}",
            "GSI1SK": f"TOPIC#{topic}#{now}",
            "storyId": story_id,
            "titleAr": story_json["title_ar_plain"],
            "titleTranslations": story_json["title_translations"],
            "ageTier": age_tier,
            "topic": topic,
            "s3Key": s3_key,
            "createdAt": now,
        }
    )

    return {
        "statusCode": 201,
        "headers": {"Content-Type": "application/json; charset=utf-8"},
        "body": json.dumps(story_json, ensure_ascii=False),
    }
