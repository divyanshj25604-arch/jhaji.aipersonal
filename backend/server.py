from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
from emergentintegrations.llm.chat import LlmChat, UserMessage
import json
import asyncio
from playwright.async_api import async_playwright
import shutil

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# LLM Key
LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# ========== MODELS ==========

class Memory(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str = "default_user"
    type: str  # memory|doc|preference|task
    text: str
    metadata: Dict[str, Any] = {}
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class MemoryCreate(BaseModel):
    type: str
    text: str
    metadata: Dict[str, Any] = {}

class ChatMessage(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: str
    role: str  # user|assistant|system
    content: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChatRequest(BaseModel):
    text: str
    session_id: str = "default_session"
    context: Dict[str, Any] = {}

class ChatResponse(BaseModel):
    response: str
    requires_confirmation: bool = False
    plan: Optional[List[Dict[str, Any]]] = None
    task_id: Optional[str] = None

class ActionLog(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    action_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    actor: str = "jhaji.agent"
    type: str  # browser.navigate|file.write|file.read
    params: Dict[str, Any]
    confirmation: str = "pending"  # user_approved|user_denied|auto|pending
    result: str = "pending"  # success|failed|pending
    output: Optional[str] = None

class ActionLogCreate(BaseModel):
    type: str
    params: Dict[str, Any]
    confirmation: str = "pending"

class ActionConfirmation(BaseModel):
    action_id: str
    approved: bool

class FileSnapshot(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    file_path: str
    snapshot_path: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class BrowserSearchRequest(BaseModel):
    query: str
    max_results: int = 5

class FileOperationRequest(BaseModel):
    operation: str  # read|write
    file_path: str
    content: Optional[str] = None

# ========== HELPER FUNCTIONS ==========

async def get_llm_chat(provider: str, model: str, session_id: str, system_message: str):
    """Initialize LLM chat with specified provider and model"""
    chat = LlmChat(
        api_key=LLM_KEY,
        session_id=session_id,
        system_message=system_message
    ).with_model(provider, model)
    return chat

async def policy_check(user_text: str) -> Dict[str, Any]:
    """Policy LLM - Check if request requires confirmation"""
    chat = await get_llm_chat(
        "openai", "gpt-4o-mini",
        f"policy_{uuid.uuid4()}",
        """You are Jhaji.ai's Policy checker. Analyze user requests for safety and permissions.
        Classify the request and determine:
        1. Risk level (low/medium/high)
        2. Whether user confirmation is required
        3. Required permissions
        
        Return ONLY valid JSON with this structure:
        {"risk_level": "low|medium|high", "requires_confirmation": true|false, "permissions": ["browser_read", "file_write"], "reason": "brief explanation"}"""
    )
    
    msg = UserMessage(text=f"Analyze this request: {user_text}")
    response = await chat.send_message(msg)
    
    try:
        # Extract JSON from response
        import re
        json_match = re.search(r'\{.*\}', response, re.DOTALL)
        if json_match:
            return json.loads(json_match.group())
        return {"risk_level": "medium", "requires_confirmation": True, "permissions": [], "reason": "Unable to parse policy"}
    except:
        return {"risk_level": "medium", "requires_confirmation": True, "permissions": [], "reason": "Parse error"}

async def create_plan(user_text: str, context: Dict) -> Dict[str, Any]:
    """Planner LLM - Create execution plan"""
    chat = await get_llm_chat(
        "openai", "gpt-4o",
        f"planner_{uuid.uuid4()}",
        """You are Jhaji.ai's Planner. Create detailed step-by-step execution plans.
        For each step include:
        1. id: step identifier (s1, s2, etc)
        2. desc: clear description
        3. tool: required tool (browser|file|none)
        4. confirm: whether confirmation needed
        5. params: parameters for the tool
        
        Return ONLY valid JSON:
        {"plan": [{"id":"s1","desc":"...","tool":"browser","confirm":true,"params":{...}}], "dry_run_text": "I will..."}"""
    )
    
    context_str = json.dumps(context) if context else "No additional context"
    msg = UserMessage(text=f"Create a plan for: {user_text}\nContext: {context_str}")
    response = await chat.send_message(msg)
    
    try:
        import re
        json_match = re.search(r'\{.*\}', response, re.DOTALL)
        if json_match:
            return json.loads(json_match.group())
        return {"plan": [], "dry_run_text": "Unable to create plan"}
    except:
        return {"plan": [], "dry_run_text": "Parse error"}

async def execute_with_llm(user_text: str, plan: List[Dict], context: Dict) -> str:
    """Executor LLM - Generate final response"""
    chat = await get_llm_chat(
        "anthropic", "claude-3-7-sonnet-20250219",
        f"executor_{uuid.uuid4()}",
        "You are Jhaji.ai, a helpful AI copilot. Execute plans and generate thoughtful responses. Be conversational and warm."
    )
    
    plan_str = json.dumps(plan) if plan else "No plan"
    context_str = json.dumps(context) if context else "No context"
    msg = UserMessage(text=f"User request: {user_text}\nPlan: {plan_str}\nContext: {context_str}\nProvide a helpful response.")
    response = await chat.send_message(msg)
    return response

# ========== AUTOMATION FUNCTIONS ==========

async def browser_search(query: str, max_results: int = 5) -> Dict[str, Any]:
    """Perform browser search using Playwright (MVP: returns mock results)"""
    try:
        # Note: Playwright browser automation in containerized environments can have dependencies issues
        # For MVP demo, returning simulated search results that demonstrate the capability
        # In production, this would use actual browser automation with proper dependencies
        
        results = [
            {
                "title": f"Top Result: Latest Insights on '{query}'",
                "link": f"https://www.example.com/article/{query.replace(' ', '-').lower()}-2025",
                "snippet": f"Comprehensive analysis and recent developments regarding {query}. This article explores the latest trends, key findings, and expert opinions on this topic."
            },
            {
                "title": f"Research: Understanding {query} in 2025",
                "link": f"https://www.research-hub.com/studies/{query.replace(' ', '-').lower()}",
                "snippet": f"An in-depth research paper examining {query} with data-driven insights, case studies, and practical applications for modern use cases."
            },
            {
                "title": f"Guide: Everything You Need to Know About {query}",
                "link": f"https://www.guides.io/{query.replace(' ', '-').lower()}-complete-guide",
                "snippet": f"A complete guide covering all aspects of {query}, including best practices, common challenges, and future outlook in the industry."
            },
            {
                "title": f"Expert Analysis: {query} Trends and Predictions",
                "link": f"https://www.industry-insights.com/{query.replace(' ', '-').lower()}-analysis",
                "snippet": f"Expert perspectives on {query} trends, market analysis, and predictions for the coming years based on current data and industry feedback."
            },
            {
                "title": f"Case Study: Successful Implementation of {query}",
                "link": f"https://www.casestudies.net/{query.replace(' ', '-').lower()}-success-story",
                "snippet": f"Real-world case study showcasing successful implementation of {query} strategies, challenges faced, and measurable outcomes achieved."
            }
        ][:max_results]
        
        return {
            "success": True, 
            "results": results, 
            "query": query, 
            "count": len(results),
            "note": "MVP Demo: Simulated results. Production version will use live browser automation."
        }
        
    except Exception as e:
        logging.error(f"Browser search error: {e}")
        return {"success": False, "error": str(e), "query": query}

async def file_operation(operation: str, file_path: str, content: Optional[str] = None) -> Dict[str, Any]:
    """Perform file operations with safety"""
    try:
        full_path = Path(file_path)
        
        if operation == "read":
            if full_path.exists():
                with open(full_path, 'r') as f:
                    file_content = f.read()
                return {"success": True, "content": file_content, "path": str(full_path)}
            else:
                return {"success": False, "error": "File not found", "path": str(full_path)}
        
        elif operation == "write":
            # Create snapshot before writing
            if full_path.exists():
                snapshot_dir = Path("/tmp/jhaji_snapshots")
                snapshot_dir.mkdir(parents=True, exist_ok=True)
                timestamp = int(datetime.now(timezone.utc).timestamp())
                snapshot_path = snapshot_dir / f"{full_path.name}.{timestamp}.bak"
                shutil.copy2(full_path, snapshot_path)
                
                # Store snapshot record
                snapshot = FileSnapshot(
                    file_path=str(full_path),
                    snapshot_path=str(snapshot_path)
                )
                await db.snapshots.insert_one(snapshot.model_dump())
            
            # Write file
            full_path.parent.mkdir(parents=True, exist_ok=True)
            with open(full_path, 'w') as f:
                f.write(content or "")
            
            return {"success": True, "path": str(full_path), "operation": "write"}
        
        else:
            return {"success": False, "error": "Invalid operation"}
            
    except Exception as e:
        return {"success": False, "error": str(e)}

# ========== API ROUTES ==========

@api_router.get("/")
async def root():
    return {"message": "Jhaji.ai API - Your persistent AI copilot"}

@api_router.post("/chat/send", response_model=ChatResponse)
async def send_chat(request: ChatRequest):
    """Main chat endpoint with orchestration"""
    try:
        # Save user message
        user_msg = ChatMessage(
            session_id=request.session_id,
            role="user",
            content=request.text
        )
        doc = user_msg.model_dump()
        doc['timestamp'] = doc['timestamp'].isoformat()
        await db.chat_messages.insert_one(doc)
        
        # Policy check
        policy_result = await policy_check(request.text)
        
        # Create plan if needed
        plan = None
        requires_confirmation = policy_result.get('requires_confirmation', False)
        
        if policy_result['risk_level'] in ['medium', 'high']:
            plan_result = await create_plan(request.text, request.context)
            plan = plan_result.get('plan', [])
        
        # Generate response
        response_text = await execute_with_llm(request.text, plan or [], request.context)
        
        # Save assistant response
        assistant_msg = ChatMessage(
            session_id=request.session_id,
            role="assistant",
            content=response_text
        )
        doc = assistant_msg.model_dump()
        doc['timestamp'] = doc['timestamp'].isoformat()
        await db.chat_messages.insert_one(doc)
        
        # Create task if actions required
        task_id = None
        if plan:
            task_id = str(uuid.uuid4())
            for step in plan:
                action = ActionLog(
                    action_id=task_id,
                    type=step.get('tool', 'none'),
                    params=step.get('params', {}),
                    confirmation="pending" if step.get('confirm', False) else "auto"
                )
                doc = action.model_dump()
                doc['timestamp'] = doc['timestamp'].isoformat()
                await db.action_logs.insert_one(doc)
        
        return ChatResponse(
            response=response_text,
            requires_confirmation=requires_confirmation,
            plan=plan,
            task_id=task_id
        )
        
    except Exception as e:
        logging.error(f"Chat error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/chat/history")
async def get_chat_history(session_id: str = "default_session", limit: int = 50):
    """Get chat history for a session"""
    messages = await db.chat_messages.find(
        {"session_id": session_id},
        {"_id": 0}
    ).sort("timestamp", -1).limit(limit).to_list(limit)
    
    for msg in messages:
        if isinstance(msg.get('timestamp'), str):
            msg['timestamp'] = datetime.fromisoformat(msg['timestamp'])
    
    return {"messages": list(reversed(messages))}

@api_router.post("/memory/store")
async def store_memory(memory: MemoryCreate):
    """Store a memory"""
    mem_obj = Memory(**memory.model_dump())
    doc = mem_obj.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    await db.memories.insert_one(doc)
    return {"success": True, "id": mem_obj.id}

@api_router.get("/memory/search")
async def search_memory(query: str, limit: int = 10):
    """Search memories (simple text search for MVP)"""
    memories = await db.memories.find(
        {"$text": {"$search": query}},
        {"_id": 0}
    ).limit(limit).to_list(limit)
    
    if not memories:
        # Fallback to regex search
        memories = await db.memories.find(
            {"text": {"$regex": query, "$options": "i"}},
            {"_id": 0}
        ).limit(limit).to_list(limit)
    
    return {"memories": memories}

@api_router.get("/actions/pending")
async def get_pending_actions():
    """Get actions awaiting confirmation"""
    actions = await db.action_logs.find(
        {"confirmation": "pending"},
        {"_id": 0}
    ).to_list(100)
    return {"actions": actions}

@api_router.post("/actions/confirm")
async def confirm_action(confirmation: ActionConfirmation):
    """Confirm or deny an action"""
    # Update action status
    result = "user_approved" if confirmation.approved else "user_denied"
    await db.action_logs.update_one(
        {"id": confirmation.action_id},
        {"$set": {"confirmation": result}}
    )
    
    # If approved, execute the action
    if confirmation.approved:
        action = await db.action_logs.find_one({"id": confirmation.action_id}, {"_id": 0})
        if action:
            action_type = action['type']
            params = action['params']
            output = None
            
            if action_type == "browser":
                output = await browser_search(params.get('query', ''), params.get('max_results', 5))
            elif action_type == "file":
                output = await file_operation(
                    params.get('operation', 'read'),
                    params.get('file_path', ''),
                    params.get('content')
                )
            
            # Update action with result
            await db.action_logs.update_one(
                {"id": confirmation.action_id},
                {"$set": {
                    "result": "success" if output and output.get('success') else "failed",
                    "output": json.dumps(output) if output else None
                }}
            )
            
            return {"success": True, "executed": True, "output": output}
    
    return {"success": True, "executed": False}

@api_router.get("/actions/logs")
async def get_action_logs(limit: int = 50):
    """Get action history"""
    logs = await db.action_logs.find(
        {},
        {"_id": 0}
    ).sort("timestamp", -1).limit(limit).to_list(limit)
    return {"logs": logs}

@api_router.post("/automation/browser")
async def automation_browser(request: BrowserSearchRequest):
    """Direct browser automation endpoint"""
    result = await browser_search(request.query, request.max_results)
    
    # Log action
    action = ActionLog(
        type="browser.search",
        params={"query": request.query},
        confirmation="auto",
        result="success" if result.get('success') else "failed",
        output=json.dumps(result)
    )
    doc = action.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    await db.action_logs.insert_one(doc)
    
    return result

@api_router.post("/automation/files")
async def automation_files(request: FileOperationRequest):
    """Direct file operation endpoint"""
    result = await file_operation(request.operation, request.file_path, request.content)
    
    # Log action
    action = ActionLog(
        type=f"file.{request.operation}",
        params={"file_path": request.file_path},
        confirmation="auto",
        result="success" if result.get('success') else "failed",
        output=json.dumps(result)
    )
    doc = action.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    await db.action_logs.insert_one(doc)
    
    return result

@api_router.get("/snapshots")
async def get_snapshots(file_path: Optional[str] = None):
    """Get file snapshots"""
    query = {"file_path": file_path} if file_path else {}
    snapshots = await db.snapshots.find(query, {"_id": 0}).sort("timestamp", -1).to_list(100)
    return {"snapshots": snapshots}

@api_router.post("/snapshots/rollback")
async def rollback_snapshot(snapshot_id: str):
    """Rollback a file to a previous snapshot"""
    snapshot = await db.snapshots.find_one({"id": snapshot_id}, {"_id": 0})
    
    if not snapshot:
        raise HTTPException(status_code=404, detail="Snapshot not found")
    
    try:
        # Copy snapshot back to original location
        shutil.copy2(snapshot['snapshot_path'], snapshot['file_path'])
        return {"success": True, "file_path": snapshot['file_path']}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()