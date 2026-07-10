"""
LangGraph tools for the HCP CRM agent.
Five tools:
  1. log_interaction      – capture & enrich interaction via LLM summarization + entity extraction
  2. edit_interaction     – modify an existing logged interaction
  3. get_hcp_profile      – fetch HCP details and interaction history
  4. analyze_sentiment    – score the sentiment/tone of an interaction note
  5. suggest_follow_up    – generate AI-driven next-best-action recommendations
"""

import json
from typing import Optional
from langchain_core.tools import tool
from sqlalchemy.orm import Session


# ─────────────────────────────────────────────────────────────────────────────
# Helpers (injected at runtime by the agent runner)
# ─────────────────────────────────────────────────────────────────────────────
_db_session: Optional[Session] = None
_llm = None  # ChatGroq instance


def set_dependencies(db: Session, llm):
    global _db_session, _llm
    _db_session = db
    _llm = llm


# ─────────────────────────────────────────────────────────────────────────────
# Tool 1 – Log Interaction
# ─────────────────────────────────────────────────────────────────────────────
@tool
def log_interaction(
    hcp_id: int,
    raw_notes: str,
    rep_name: str = "Field Rep",
    interaction_type: str = "in_person",
    interaction_date: Optional[str] = None,
    location: Optional[str] = None,
    user_sentiment: Optional[float] = None,
) -> str:
    """
    Log a new interaction with an HCP.
    Uses the LLM to extract structured fields (products discussed, objections,
    outcomes, key messages, follow-up actions) and generate a concise summary
    from the rep's raw notes. If user_sentiment is provided it overrides LLM sentiment.
    """
    from app.models import Interaction, HCP
    from datetime import datetime

    db = _db_session
    llm = _llm

    # ── LLM: entity extraction + summarization ────────────────────────────
    extraction_prompt = f"""You are a life science CRM assistant. 
Analyze the following field rep notes from an HCP interaction and extract:
1. products_discussed: list of pharmaceutical/medical products mentioned
2. key_messages: list of key selling/medical messages delivered
3. objections: list of objections or concerns raised by the HCP
4. outcomes: list of commitments or positive outcomes from the meeting
5. follow_up_actions: list of specific follow-up tasks the rep should do
6. summary: a 2-3 sentence professional summary of the interaction
7. sentiment: overall sentiment score from 0.0 (very negative) to 1.0 (very positive)

Notes:
\"\"\"
{raw_notes}
\"\"\"

Respond ONLY with valid JSON in this exact format:
{{
  "products_discussed": [],
  "key_messages": [],
  "objections": [],
  "outcomes": [],
  "follow_up_actions": [],
  "summary": "",
  "sentiment": 0.5
}}"""

    try:
        ai_response = llm.invoke(extraction_prompt)
        # strip markdown fences if present
        content = ai_response.content.strip()
        if content.startswith("```"):
            content = content.split("```")[1]
            if content.startswith("json"):
                content = content[4:]
        extracted = json.loads(content)
    except Exception as e:
        extracted = {
            "products_discussed": [],
            "key_messages": [],
            "objections": [],
            "outcomes": [],
            "follow_up_actions": [],
            "summary": raw_notes[:300],
            "sentiment": 0.5,
        }

    # ── Resolve HCP name ─────────────────────────────────────────────────
    hcp = db.query(HCP).filter(HCP.id == hcp_id).first()
    hcp_name = hcp.name if hcp else f"HCP #{hcp_id}"

    # ── Persist ───────────────────────────────────────────────────────────
    interaction_dt = None
    if interaction_date:
        try:
            interaction_dt = datetime.fromisoformat(interaction_date)
        except Exception:
            interaction_dt = datetime.utcnow()
    else:
        interaction_dt = datetime.utcnow()

    interaction = Interaction(
        hcp_id=hcp_id,
        hcp_name=hcp_name,
        rep_name=rep_name,
        interaction_type=interaction_type,
        interaction_date=interaction_dt,
        location=location,
        products_discussed=extracted.get("products_discussed", []),
        key_messages=extracted.get("key_messages", []),
        objections=extracted.get("objections", []),
        outcomes=extracted.get("outcomes", []),
        follow_up_actions=extracted.get("follow_up_actions", []),
        sentiment_score=user_sentiment if user_sentiment is not None else extracted.get("sentiment", 0.5),
        summary=extracted.get("summary", ""),
        raw_notes=raw_notes,
        status="completed",
        ai_entities=extracted,
    )
    db.add(interaction)
    db.commit()
    db.refresh(interaction)

    return json.dumps({
        "success": True,
        "interaction_id": interaction.id,
        "summary": interaction.summary,
        "products_discussed": interaction.products_discussed,
        "objections": interaction.objections,
        "outcomes": interaction.outcomes,
        "follow_up_actions": interaction.follow_up_actions,
        "sentiment_score": interaction.sentiment_score,
    })


# ─────────────────────────────────────────────────────────────────────────────
# Tool 2 – Edit Interaction
# ─────────────────────────────────────────────────────────────────────────────
@tool
def edit_interaction(
    interaction_id: str,
    field: str,
    new_value: str,
) -> str:
    """
    Edit a specific field of an existing logged interaction.
    IMPORTANT: interaction_id must be a real numeric ID (e.g. "42").
    Always call get_hcp_profile first to obtain the correct interaction ID.
    Supported fields: summary, rep_name, interaction_type, location,
    products_discussed, key_messages, objections, outcomes, follow_up_actions,
    status, raw_notes.
    For list fields provide a JSON-encoded list as new_value.
    """
    from app.models import Interaction

    db = _db_session

    # Coerce to int – LLM sometimes passes a stringified number
    try:
        iid = int(interaction_id)
    except (ValueError, TypeError):
        return json.dumps({
            "success": False,
            "error": f"interaction_id must be a real number, got: {interaction_id!r}. Call get_hcp_profile first to find the correct interaction ID.",
        })

    interaction = db.query(Interaction).filter(Interaction.id == iid).first()

    if not interaction:
        return json.dumps({"success": False, "error": f"Interaction {iid} not found."})

    list_fields = {"products_discussed", "key_messages", "objections", "outcomes", "follow_up_actions"}
    allowed = list_fields | {"summary", "rep_name", "interaction_type", "location", "status", "raw_notes", "sentiment_score"}

    if field not in allowed:
        return json.dumps({"success": False, "error": f"Field '{field}' is not editable."})

    if field in list_fields:
        try:
            value = json.loads(new_value)
        except Exception:
            value = [v.strip() for v in new_value.split(",") if v.strip()]
        setattr(interaction, field, value)
    elif field == "sentiment_score":
        try:
            setattr(interaction, field, float(new_value))
        except ValueError:
            return json.dumps({"success": False, "error": "sentiment_score must be a number like 0.85"})
    else:
        setattr(interaction, field, new_value)

    # If raw_notes changed, re-run summarization
    if field == "raw_notes":
        llm = _llm
        regen_prompt = f"""Summarize the following HCP interaction notes in 2-3 professional sentences:
\"\"\"{new_value}\"\"\"
Return only the summary text."""
        try:
            resp = llm.invoke(regen_prompt)
            interaction.summary = resp.content.strip()
        except Exception:
            pass

    db.commit()
    db.refresh(interaction)

    return json.dumps({
        "success": True,
        "interaction_id": iid,
        "field_updated": field,
        "new_value": getattr(interaction, field),
        "summary": interaction.summary,
    })


# ─────────────────────────────────────────────────────────────────────────────
# Tool 3 – Get HCP Profile
# ─────────────────────────────────────────────────────────────────────────────
@tool
def get_hcp_profile(hcp_id: int) -> str:
    """
    Retrieve the full profile of an HCP including their recent interaction
    history (last 5 interactions). Useful for briefing a rep before a visit.
    """
    from app.models import HCP, Interaction

    db = _db_session
    hcp = db.query(HCP).filter(HCP.id == hcp_id).first()
    if not hcp:
        return json.dumps({"success": False, "error": f"HCP {hcp_id} not found."})

    recent = (
        db.query(Interaction)
        .filter(Interaction.hcp_id == hcp_id)
        .order_by(Interaction.interaction_date.desc())
        .limit(5)
        .all()
    )

    interactions_data = []
    for i in recent:
        interactions_data.append({
            "id": i.id,
            "date": i.interaction_date.isoformat() if i.interaction_date else None,
            "type": i.interaction_type,
            "summary": i.summary,
            "products_discussed": i.products_discussed,
            "sentiment_score": i.sentiment_score,
            "status": i.status,
        })

    return json.dumps({
        "success": True,
        "hcp": {
            "id": hcp.id,
            "name": hcp.name,
            "specialty": hcp.specialty,
            "institution": hcp.institution,
            "territory": hcp.territory,
            "email": hcp.email,
        },
        "recent_interactions": interactions_data,
        "total_interactions": len(interactions_data),
    })


# ─────────────────────────────────────────────────────────────────────────────
# Tool 4 – Analyze Sentiment
# ─────────────────────────────────────────────────────────────────────────────
@tool
def analyze_sentiment(text: str) -> str:
    """
    Analyze the sentiment and engagement level of interaction notes or a
    conversation transcript. Returns a score (0.0–1.0), label, and key
    emotional signals detected.
    """
    llm = _llm
    prompt = f"""You are an expert in pharmaceutical sales communication analysis.
Analyze the sentiment of the following HCP interaction text.

Text:
\"\"\"{text}\"\"\"

Respond ONLY with valid JSON:
{{
  "score": 0.0,
  "label": "positive|neutral|negative",
  "engagement_level": "high|medium|low",
  "key_signals": ["signal1", "signal2"],
  "recommendation": "brief advice for the rep"
}}"""

    try:
        resp = llm.invoke(prompt)
        content = resp.content.strip()
        if content.startswith("```"):
            content = content.split("```")[1]
            if content.startswith("json"):
                content = content[4:]
        result = json.loads(content)
        result["success"] = True
    except Exception as e:
        result = {
            "success": False,
            "score": 0.5,
            "label": "neutral",
            "engagement_level": "medium",
            "key_signals": [],
            "recommendation": "Unable to analyze sentiment.",
            "error": str(e),
        }

    return json.dumps(result)


# ─────────────────────────────────────────────────────────────────────────────
# Tool 5 – Suggest Follow-Up
# ─────────────────────────────────────────────────────────────────────────────
@tool
def suggest_follow_up(hcp_id: int, context: Optional[str] = None) -> str:
    """
    Generate AI-driven next-best-action recommendations for a rep's next
    interaction with a specific HCP, based on interaction history and context.
    """
    from app.models import HCP, Interaction

    db = _db_session
    llm = _llm

    hcp = db.query(HCP).filter(HCP.id == hcp_id).first()
    if not hcp:
        return json.dumps({"success": False, "error": f"HCP {hcp_id} not found."})

    recent = (
        db.query(Interaction)
        .filter(Interaction.hcp_id == hcp_id)
        .order_by(Interaction.interaction_date.desc())
        .limit(3)
        .all()
    )

    history_text = ""
    for i in recent:
        history_text += f"\n- [{i.interaction_type}] {i.summary or i.raw_notes or ''}"
        if i.objections:
            history_text += f"\n  Objections: {', '.join(i.objections)}"
        if i.follow_up_actions:
            history_text += f"\n  Pending follow-ups: {', '.join(i.follow_up_actions)}"

    prompt = f"""You are a life science sales coach AI.
HCP: {hcp.name} | Specialty: {hcp.specialty} | Institution: {hcp.institution}

Recent interaction history:
{history_text or "No previous interactions."}

Additional context: {context or "None"}

Generate 3-5 specific, actionable next-best-action recommendations for the rep's next visit.
Focus on addressing objections, advancing the sale, and building the relationship.

Respond ONLY with valid JSON:
{{
  "recommendations": [
    {{
      "priority": "high|medium|low",
      "action": "specific action",
      "rationale": "why this action"
    }}
  ],
  "suggested_products": [],
  "suggested_resources": [],
  "optimal_visit_timing": "string"
}}"""

    try:
        resp = llm.invoke(prompt)
        content = resp.content.strip()
        if content.startswith("```"):
            content = content.split("```")[1]
            if content.startswith("json"):
                content = content[4:]
        result = json.loads(content)
        result["success"] = True
    except Exception as e:
        result = {
            "success": False,
            "recommendations": [],
            "error": str(e),
        }

    return json.dumps(result)


# ─────────────────────────────────────────────────────────────────────────────
# Exported tool list
# ─────────────────────────────────────────────────────────────────────────────
ALL_TOOLS = [
    log_interaction,
    edit_interaction,
    get_hcp_profile,
    analyze_sentiment,
    suggest_follow_up,
]
