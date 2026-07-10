"""
Direct REST endpoints for each LangGraph tool – useful for the structured form flow
and for the video demo of individual tools.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
import json

from app.database import get_db
from app.config import settings
from langchain_groq import ChatGroq

router = APIRouter(prefix="/tools", tags=["Agent Tools"])


def _get_llm():
    return ChatGroq(
        api_key=settings.groq_api_key,
        model=settings.groq_model_primary,
        temperature=0.1,
    )


def _inject(db):
    from app.agent.tools import set_dependencies
    set_dependencies(db, _get_llm())


# ── 1. Log Interaction ────────────────────────────────────────────────────────
class LogInteractionRequest(BaseModel):
    hcp_id: int
    raw_notes: str
    rep_name: str = "Field Rep"
    interaction_type: str = "in_person"
    interaction_date: Optional[str] = None
    location: Optional[str] = None
    user_sentiment: Optional[float] = None


@router.post("/log-interaction")
def api_log_interaction(req: LogInteractionRequest, db: Session = Depends(get_db)):
    _inject(db)
    from app.agent.tools import log_interaction
    result = log_interaction.invoke({
        "hcp_id": req.hcp_id,
        "raw_notes": req.raw_notes,
        "rep_name": req.rep_name,
        "interaction_type": req.interaction_type,
        "interaction_date": req.interaction_date,
        "location": req.location,
        "user_sentiment": req.user_sentiment,
    })
    return json.loads(result)


# ── 2. Edit Interaction ───────────────────────────────────────────────────────
class EditInteractionRequest(BaseModel):
    interaction_id: int
    field: str
    new_value: str


@router.post("/edit-interaction")
def api_edit_interaction(req: EditInteractionRequest, db: Session = Depends(get_db)):
    _inject(db)
    from app.agent.tools import edit_interaction
    result = edit_interaction.invoke({
        "interaction_id": str(req.interaction_id),
        "field": req.field,
        "new_value": req.new_value,
    })
    return json.loads(result)


# ── 3. Get HCP Profile ────────────────────────────────────────────────────────
@router.get("/hcp-profile/{hcp_id}")
def api_get_hcp_profile(hcp_id: int, db: Session = Depends(get_db)):
    _inject(db)
    from app.agent.tools import get_hcp_profile
    result = get_hcp_profile.invoke({"hcp_id": hcp_id})
    return json.loads(result)


# ── 4. Analyze Sentiment ──────────────────────────────────────────────────────
class SentimentRequest(BaseModel):
    text: str


@router.post("/analyze-sentiment")
def api_analyze_sentiment(req: SentimentRequest, db: Session = Depends(get_db)):
    _inject(db)
    from app.agent.tools import analyze_sentiment
    result = analyze_sentiment.invoke({"text": req.text})
    return json.loads(result)


# ── 5. Suggest Follow-Up ──────────────────────────────────────────────────────
class FollowUpRequest(BaseModel):
    hcp_id: int
    context: Optional[str] = None


@router.post("/suggest-follow-up")
def api_suggest_follow_up(req: FollowUpRequest, db: Session = Depends(get_db)):
    _inject(db)
    from app.agent.tools import suggest_follow_up
    result = suggest_follow_up.invoke({"hcp_id": req.hcp_id, "context": req.context})
    return json.loads(result)
