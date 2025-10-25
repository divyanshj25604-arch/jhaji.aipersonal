# Jhaji.ai v2 (Media-Enhanced)
This integrated local build includes chat, image generation, video generation (Replicate), media upload/analysis and persistent SQLite memory.
## Setup
1. Backend
```
cd backend
npm install
cp ../.env.example .env
# paste your OpenAI and Replicate keys into .env
npm run dev
```
2. Frontend
```
cd frontend
npm install
npm run dev
```
Notes:
- Put OpenAI / Replicate keys in backend .env
- Uploaded files saved to backend/uploads and outputs to backend/outputs
- DB file at backend/db/jhaji_memory.sqlite
- Some API calls are placeholders if keys are missing.
