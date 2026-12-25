# Hikaya Kids (`hikaya_kids`)

AI-powered Arabic story-learning mobile app for children aged **2–14** living abroad, supporting **Arabic (Fusha + optional dialect hints)** alongside **English, French, German, and Spanish**.

Built with **Flutter** (iOS & Android) and **AWS Serverless** (Cognito, API Gateway, Lambda, DynamoDB, S3, Amazon Bedrock, Amazon Polly, Amazon Transcribe).

## Project Structure

```text
hikaya_kids/
├── docs/
│   ├── ARCHITECTURE.md       # System design, DynamoDB schema, API spec, privacy & cost plan
│   └── BEDROCK_PROMPT.md     # Structured JSON prompt, guardrails, and sample story payload
├── app/                      # Flutter starter app (iOS / Android)
│   ├── pubspec.yaml
│   ├── l10n.yaml
│   └── lib/
│       ├── main.dart
│       ├── l10n/             # EN, FR, DE, ES, AR localization files
│       ├── models/           # AgeTier & Story models
│       └── screens/          # Home & interactive RTL StoryReader
└── backend/                  # AWS SAM serverless backend (Python 3.12)
    ├── template.yaml         # Cognito, HTTP API, Lambda, DynamoDB, S3
    └── functions/
        ├── generate_story/   # Bedrock + Polly -> S3 + DynamoDB
        └── get_story/        # Fetch story + localized glossary
```

## Quickstart

### 1. Local Prerequisites
Your environment currently has `aws` CLI and `python` installed. To run the mobile app and deploy the backend, install:
- **Flutter SDK**: https://docs.flutter.dev/get-started/install
- **AWS SAM CLI**: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html

### 2. Deploy the AWS Backend
```powershell
cd backend
sam build
sam deploy --guided
```
> Make sure Amazon Bedrock model access is enabled in your AWS region (e.g., `us-east-1` or `eu-central-1` for lower latency in Europe).

### 3. Run the Flutter App
```powershell
cd app
flutter pub get
flutter gen-l10n
flutter run
```
By default, `app/` ships with a rich sample story so you can test the RTL reader, *tashkeel* toggle, and 4-language tap-a-word popup **before** connecting to AWS.
