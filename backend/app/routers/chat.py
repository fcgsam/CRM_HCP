from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import Optional, Any
from pydantic import BaseModel
from app.database import get_db
from app.schemas import ChatRequest, ChatResponse
from app.agent.graph import run_agent, extract_form_data

router = APIRouter(prefix="/chat", tags=["Chat Agent"])


@router.post("/", response_model=ChatResponse)
def chat(request: ChatRequest, db: Session = Depends(get_db)):
    history = [
        {"role": msg.role, "content": msg.content}
        for msg in (request.conversation_history or [])
    ]

    message = request.message
    if request.hcp_id:
        message = f"[HCP ID: {request.hcp_id}] {message}"

    try:
        result = run_agent(db, message, history)
    except Exception as e:
        return ChatResponse(
            response=f"Sorry, I encountered an error: {str(e)[:200]}. Please try rephrasing.",
            action_taken=None,
            interaction_id=None,
            structured_data=None,
        )

    return ChatResponse(
        response=result["response"],
        action_taken=result.get("action_taken"),
        interaction_id=result.get("interaction_id"),
        structured_data=result.get("structured_data"),
    )


class ExtractRequest(BaseModel):
    message: str
    hcp_id: Optional[int] = None
    current_form: Optional[Any] = None


@router.post("/extract")
def extract(request: ExtractRequest, db: Session = Depends(get_db)):
    """Extract/update structured form fields from a natural language message WITHOUT saving."""
    try:
        result = extract_form_data(db, request.message, request.hcp_id, request.current_form)
        return result
    except Exception as e:
        return {"success": False, "ai_reply": f"Error: {str(e)[:100]}"}
