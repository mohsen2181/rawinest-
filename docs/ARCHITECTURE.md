# Hikaya Kids — Architecture Blueprint

## 1. High-Level AWS Architecture

```mermaid
flowchart LR
    App["Flutter App\n(iOS / Android)"]
    Cognito["Amazon Cognito\n(Parent Auth)"]
    APIGW["API Gateway\n(HTTP API)"]
    GenLambda["Lambda\n(generate_story)"]
    GetLambda["Lambda\n(get_story)"]
    Bedrock["Amazon Bedrock\n(LLM + Guardrails)"]
    Polly["Amazon Polly\n(Arabic TTS)"]
    S3["Amazon S3 + CloudFront\n(Story JSON & Audio)"]
    DDB["Amazon DynamoDB\n(Profiles, Progress, Catalog)"]

    App --> Cognito
    App --> APIGW
    APIGW --> GenLambda
    APIGW --> GetLambda
    GenLambda --> Bedrock
    GenLambda --> Polly
    GenLambda --> S3
    GenLambda --> DDB
    GetLambda --> DDB
    GetLambda --> S3
```

### Core Principle: Generate Once, Serve in 4 Languages
Every generated story stores Arabic text (with and without *tashkeel*) **plus** a word-level glossary translated into **English (`en`), French (`fr`), German (`de`), and Spanish (`es`)**. This avoids regenerating stories per language and cuts AI costs significantly.

---

## 2. Age-Tier System (Ages 2–14)

| Tier ID | Age Range | Scenes | Words / Scene | Default *Tashkeel* | UI Personality |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `sprout` | 2–5 | 3–5 | 5–12 | Full | Rounded, pastel, auto-play audio, giant tap targets |
| `explorer` | 6–9 | 6–8 | 20–40 | Full (toggleable) | Playful, colorful, karaoke highlighting, stickers |
| `navigator` | 10–14 | 8–10 | 50–90 | Partial / Off (toggleable) | Clean, modern, XP/streaks, vocab flashcards |

---

## 3. DynamoDB Single-Table Design (`HikayaTable`)

Primary key: `PK` (String), `SK` (String)  
GSI1 (`GSI1PK`, `GSI1SK`): query public/curated library stories by `ageTier` and `topic`.

| Entity | `PK` | `SK` | Key Attributes |
| :--- | :--- | :--- | :--- |
| Parent Account | `PARENT#<cognitoSub>` | `PROFILE` | `email`, `uiLanguage`, `pinHash`, `consentAt`, `createdAt` |
| Child Profile | `PARENT#<cognitoSub>` | `CHILD#<childId>` | `name`, `avatarId`, `ageTier`, `supportLanguage`, `dialectHint`, `streakDays` |
| Story Metadata | `STORY#<storyId>` | `META` | `titleAr`, `titleTranslations`, `ageTier`, `topic`, `s3Key`, `audioPrefix`, `isLibrary`, `createdAt` |
| Reading Progress | `CHILD#<childId>` | `READ#<storyId>` | `completed`, `lastSceneIndex`, `quizScore`, `updatedAt` |
| Saved Word | `CHILD#<childId>` | `WORD#<wordAr>` | `lemma`, `translations`, `reviewCount`, `nextReviewAt` |

---

## 4. REST API Endpoints

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/stories/generate` | Cognito | Generates a new story via Bedrock + Polly, saves to S3 & DynamoDB |
| `GET` | `/stories/{storyId}` | Cognito | Returns story metadata, JSON content (or S3 URL), and audio URLs |
| `GET` | `/library?tier=explorer&topic=space` | Cognito | Lists pre-generated instant-play stories for a tier/topic |
| `POST` | `/children/{childId}/progress` | Cognito | Saves scene progress, quiz score, and updates reading streak |
| `POST` | `/children/{childId}/vocab` | Cognito | Bookmarks a word for flashcard review |

---

## 5. Security, Privacy & Compliance (COPPA / GDPR-K)
- **Parent-only authentication:** No email, password, or tracking IDs collected directly from children.
- **Parental gate:** Accessing settings, billing, or external links requires a simple parent PIN/math check.
- **No targeted ads or behavioral tracking.**
- **Bedrock Guardrails:** Block violence, frightening imagery, adult themes, hate speech, and unsafe advice before any story reaches the child.
- **EU Data Residency:** Prefer `eu-central-1` (Frankfurt) or `eu-west-1` (Ireland) for European families.

---

## 6. Cost-Control Strategy
1. **Pre-generated Library:** Seed 20–30 curated stories per tier in S3 so first-time users read instantly at near-zero marginal cost.
2. **Cache Audio & JSON in S3 + CloudFront:** Never re-run Polly or Bedrock on re-reads; support offline downloads on the device.
3. **Daily Generation Quota:** e.g., 1–3 custom AI stories per day on the free tier, unlimited library reads.
4. **Two-Pass Quality Check:** Validate *tashkeel* accuracy on curated library stories before marking `isLibrary = true`.
