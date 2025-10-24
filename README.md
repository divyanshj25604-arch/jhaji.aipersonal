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
