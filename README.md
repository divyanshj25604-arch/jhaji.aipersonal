<<<<<<< HEAD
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
=======
# Jhaji.ai - AI Copilot MVP

A persistent AI copilot that understands context, remembers across sessions, executes workflows, and interacts conversationally.

## 🚀 Features Implemented (MVP)

### Core Features
- **Conversational AI Chat**: Multi-LLM orchestration with GPT-4o/GPT-5 and Claude Sonnet 4
- **Memory System**: Store and search episodic memories across sessions
- **Browser Automation**: Web search capabilities (MVP: simulated results)
- **File Operations**: Read/write files with automatic snapshot & rollback
- **Action Confirmation**: Safety-first approach with user confirmation for privileged operations
- **Action Logging**: Complete audit trail of all actions

````markdown
# Jhaji.ai - AI Copilot MVP

A persistent AI copilot that understands context, remembers across sessions, executes workflows, and interacts conversationally.

## 🚀 Features Implemented (MVP)

### Core Features
- **Conversational AI Chat**: Multi-LLM orchestration with GPT-4o/GPT-5 and Claude Sonnet 4
- **Memory System**: Store and search episodic memories across sessions
- **Browser Automation**: Web search capabilities (MVP: simulated results)
- **File Operations**: Read/write files with automatic snapshot & rollback
- **Action Confirmation**: Safety-first approach with user confirmation for privileged operations
- **Action Logging**: Complete audit trail of all actions

### LLM Orchestration

The system uses multiple LLMs for different tasks:

1. **Policy LLM (GPT-4o-mini)**: Fast safety checks and risk assessment
2. **Planner LLM (GPT-5)**: Creates step-by-step execution plans
3. **Executor LLM (Claude Sonnet 4)**: Generates responses and executes plans

All LLMs use the **Emergent Universal Key** for simplified authentication.

## 📋 API Endpoints

### Chat
- `POST /api/chat/send` - Send message and get AI response
- `GET /api/chat/history` - Retrieve chat history

### Memory
- `POST /api/memory/store` - Store a new memory
- `GET /api/memory/search` - Search memories

### Actions
- `GET /api/actions/pending` - Get actions awaiting confirmation
- `POST /api/actions/confirm` - Approve/deny action
- `GET /api/actions/logs` - View action history

### Automation
- `POST /api/automation/browser` - Direct browser search
- `POST /api/automation/files` - File operations

### Snapshots
- `GET /api/snapshots` - List file snapshots
- `POST /api/snapshots/rollback` - Rollback file

## 🎨 UI Design

**Color Scheme**: Ocean-themed (pastel teal, ocean blue)
**Typography**: Space Grotesk for headings, Inter for body
**Glass-morphism**: Frosted glass effects with backdrop blur

## 🚀 Access

Visit: https://jhaji-copilot.preview.emergentagent.com

## 🔧 Testing Example

```bash
curl -X POST "https://jhaji-copilot.preview.emergentagent.com/api/chat/send" \
  -H "Content-Type: application/json" \
  -d '{"text": "Hello Jhaji!", "session_id": "test"}'
```

Built with ❤️ using Emergent AI Platform

---

## Local: Media-Enhanced setup (from legacy local README)

This repository also contains a local "media-enhanced" setup used during development. Keep the instructions below if you plan to run the local backend with media upload/analysis and Replicate-based generation.

### Setup

1. Backend

```bash
cd backend
npm install
cp ../.env.example .env
# paste your OpenAI and Replicate keys into .env
npm run dev
```

2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Notes:
- Put OpenAI / Replicate keys in backend .env
- Uploaded files saved to backend/uploads and outputs to backend/outputs
- DB file at backend/db/jhaji_memory.sqlite
- Some API calls are placeholders if keys are missing.

````
