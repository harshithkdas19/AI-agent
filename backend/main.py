"""
FastAPI server for AI Agent.
"""

import os
from typing import List, Optional
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from agent import run_agent_sync
from tools import list_files, read_file, FILES_DIR

app = FastAPI(
    title="AI Agent API",
    description="Gemini-powered AI Agent with Web Search, Wikipedia, and File tools",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Models ────────────────────────────────────────────────────────────────────

class Message(BaseModel):
    role: str
    content: str

class AgentRequest(BaseModel):
    query: str
    history: List[Message] = []

class AgentResponse(BaseModel):
    answer: str
    steps: list

# ── Routes ────────────────────────────────────────────────────────────────────

@app.get("/")
def root():
    return {"message": "AI Agent API is running 🤖", "docs": "/docs"}

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/agent", response_model=AgentResponse)
def agent_endpoint(req: AgentRequest):
    """Run the AI agent on a query."""
    try:
        history = [{"role": m.role, "content": m.content} for m in req.history]
        result = run_agent_sync(query=req.query, history=history)
        if not result:
            raise HTTPException(status_code=500, detail="Agent returned no result")
        return AgentResponse(**result)
    except Exception as e:
        return AgentResponse(
            answer=f"Error: {str(e)}",
            steps=[{"type": "error", "content": str(e)}],
        )

@app.get("/files")
def list_files_endpoint():
    """List all files in agent directory."""
    return {"result": list_files()}

@app.get("/files/{filename}")
def read_file_endpoint(filename: str):
    """Read a specific file."""
    return {"result": read_file(filename)}

@app.post("/files/upload")
async def upload_file(file: UploadFile = File(...)):
    """Upload a file to agent directory."""
    filepath = FILES_DIR / file.filename
    content = await file.read()
    filepath.write_bytes(content)
    return {"message": f"Uploaded '{file.filename}' successfully"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
