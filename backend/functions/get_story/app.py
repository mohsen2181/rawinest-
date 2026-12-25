import json
import os

import boto3

TABLE_NAME = os.environ["TABLE_NAME"]
BUCKET_NAME = os.environ["BUCKET_NAME"]

dynamodb = boto3.resource("dynamodb").Table(TABLE_NAME)
s3 = boto3.client("s3")


def lambda_handler(event, _context):
    story_id = (event.get("pathParameters") or {}).get("storyId")
    if not story_id:
        return {"statusCode": 400, "body": json.dumps({"error": "Missing storyId"})}

    item = dynamodb.get_item(Key={"PK": f"STORY#{story_id}", "SK": "META"}).get("Item")
    if not item:
        return {"statusCode": 404, "body": json.dumps({"error": "Story not found"})}

    obj = s3.get_object(Bucket=BUCKET_NAME, Key=item["s3Key"])
    story_json = json.loads(obj["Body"].read().decode("utf-8"))

    # Attach short-lived presigned audio URLs for secure playback / offline caching.
    for scene in story_json.get("scenes", []):
        audio_key = scene.get("audio_s3_key")
        if audio_key:
            scene["audio_url"] = s3.generate_presigned_url(
                "get_object",
                Params={"Bucket": BUCKET_NAME, "Key": audio_key},
                ExpiresIn=3600,
            )

    return {
        "statusCode": 200,
        "headers": {"Content-Type": "application/json; charset=utf-8"},
        "body": json.dumps(story_json, ensure_ascii=False),
    }
