"""
LangGraph agent graph for the HCP CRM.
Uses a ReAct-style agent that routes user messages to the appropriate tools.
"""

import json
from typing import Annotated, TypedDict, Sequence
from langchain_core.messages import BaseMessage, HumanMessage, AIMessage, SystemMessage
from langchain_groq import ChatGroq
from langgraph.graph import StateGraph, END
from langgraph.prebuilt import ToolNode
from app.config import settings
from app.agent.tools import ALL_TOOLS, set_dependencies


SYSTEM_PROMPT = """You are an AI-powered CRM assistant for life science field representatives.
You help reps log, manage, and optimize their interactions with Healthcare Professionals (HCPs).

You have access to these tools:
- log_interaction: Log a new HCP interaction (requires hcp_id integer)
- edit_interaction: Edit a logged interaction (requires real numeric interaction_id)
- get_hcp_profile: Retrieve HCP profile + recent interactions — use this to find HCP IDs and interaction IDs
- analyze_sentiment: Analyze the tone/sentiment of interaction notes
- suggest_follow_up: Generate next-best-action recommendations for an HCP

WORKFLOW RULES:
1. When user mentions an HCP by name (e.g. "Dr. Smith"), call get_hcp_profile with their numeric hcp_id.
   The HCP list with IDs is provided in the system context below.
2. To edit an interaction, FIRST call get_hcp_profile to get the real interaction IDs, THEN call edit_interaction with the correct integer ID as a string (e.g. "42").
3. To log: use log_interaction with the hcp_id integer directly.
4. Never invent or guess interaction IDs — always look them up via get_hcp_profile first.
5. Be concise and always confirm what was done."""


class AgentState(TypedDict):
    messages: Annotated[Sequence[BaseMessage], lambda x, y: list(x) + list(y)]


def build_agent(db, use_secondary_model: bool = False):
    """Build and return the compiled LangGraph agent."""
    model_name = settings.groq_model_secondary if use_secondary_model else settings.groq_model_primary

    llm = ChatGroq(
        api_key=settings.groq_api_key,
        model=model_name,
        temperature=0.1,
    )

    # Inject DB + LLM into tools
    set_dependencies(db, llm)

    # Bind tools to LLM
    llm_with_tools = llm.bind_tools(ALL_TOOLS)

    tool_node = ToolNode(ALL_TOOLS)

    # ── Nodes ────────────────────────────────────────────────────────────────
    def call_model(state: AgentState):
        messages = [SystemMessage(content=SYSTEM_PROMPT)] + list(state["messages"])
        response = llm_with_tools.invoke(messages)
        return {"messages": [response]}

    def should_continue(state: AgentState):
        last = state["messages"][-1]
        if hasattr(last, "tool_calls") and last.tool_calls:
            return "tools"
        return END

    # ── Graph ────────────────────────────────────────────────────────────────
    graph = StateGraph(AgentState)
    graph.add_node("agent", call_model)
    graph.add_node("tools", tool_node)

    graph.set_entry_point("agent")
    graph.add_conditional_edges("agent", should_continue, {"tools": "tools", END: END})
    graph.add_edge("tools", "agent")

    return graph.compile()


def run_agent(db, user_message: str, history: list = [], hcp_context: dict = None) -> dict:
    """Run the agent and return the final response + metadata."""
    from app.models import HCP

    # Build HCP directory string for context
    hcps = db.query(HCP).order_by(HCP.name).all()
    hcp_list = "\n".join([f"  - {h.name} (ID: {h.id}, Specialty: {h.specialty})" for h in hcps])
    hcp_context_str = f"\nAVAILABLE HCPs:\n{hcp_list}\n" if hcps else ""

    agent = build_agent(db)

    messages = []
    for msg in history:
        if msg["role"] == "user":
            messages.append(HumanMessage(content=msg["content"]))
        else:
            messages.append(AIMessage(content=msg["content"]))

    # Inject HCP directory into the user message context
    full_message = user_message
    if hcp_context_str:
        full_message = f"{hcp_context_str}\nUser request: {user_message}"

    messages.append(HumanMessage(content=full_message))

    try:
        result = agent.invoke({"messages": messages})
    except Exception as e:
        err_str = str(e)
        if "tool_use_failed" in err_str or "tool call validation" in err_str or "BadRequestError" in err_str:
            # Retry with a simplified message telling the agent to look up first
            retry_msg = f"{hcp_context_str}\nUser request: {user_message}\n\nNOTE: To edit, first call get_hcp_profile to find the interaction ID, then call edit_interaction with that numeric ID."
            try:
                result = agent.invoke({"messages": [HumanMessage(content=retry_msg)]})
            except Exception:
                return {
                    "response": "To edit an interaction, I need to look up the HCP first. Please tell me the HCP's name and I'll find the right interaction ID.",
                    "action_taken": None,
                    "interaction_id": None,
                    "structured_data": None,
                }
        else:
            raise

    # Extract final AI response
    final_message = None
    for msg in reversed(result["messages"]):
        if isinstance(msg, AIMessage) and msg.content:
            final_message = msg
            break

    action_taken = None
    interaction_id = None
    structured_data = None

    for msg in result["messages"]:
        if isinstance(msg, AIMessage) and hasattr(msg, "tool_calls") and msg.tool_calls:
            action_taken = msg.tool_calls[0]["name"]

    from langchain_core.messages import ToolMessage
    for msg in result["messages"]:
        if isinstance(msg, ToolMessage):
            try:
                data = json.loads(msg.content)
                if data.get("interaction_id"):
                    interaction_id = data["interaction_id"]
                structured_data = data
            except Exception:
                pass

    return {
        "response": final_message.content if final_message else "I processed your request.",
        "action_taken": action_taken,
        "interaction_id": interaction_id,
        "structured_data": structured_data,
    }


def extract_form_data(db, user_message: str, hcp_id: int = None, current_form: dict = None) -> dict:
    """
    Extract or update structured form fields from a natural language message.
    Handles both full descriptions and partial corrections/updates.
    Does NOT save to the database.
    """
    from app.models import HCP
    from langchain_groq import ChatGroq

    llm = ChatGroq(
        api_key=settings.groq_api_key,
        model=settings.groq_model_primary,
        temperature=0.1,
    )

    # Build HCP directory for name matching
    hcps = db.query(HCP).order_by(HCP.name).all()
    hcp_dir = "\n".join([f"  - {h.name} (ID: {h.id})" for h in hcps])

    # Current form context for corrections
    form_ctx = ""
    if current_form:
        form_ctx = f"""
Current form state (already filled):
- HCP: {current_form.get('hcp_search', '')}
- Attendees: {current_form.get('attendees', '')}
- Topics: {current_form.get('topics_discussed', '')}
- Materials: {current_form.get('materials_shared', '')}
- Samples: {current_form.get('samples_distributed', '')}
- Outcomes: {current_form.get('outcomes', '')}
- Follow-ups: {current_form.get('follow_up_actions', '')}
"""

    prompt = f"""You are a life science CRM assistant helping a field rep fill out an interaction form.
The rep may give you a full description OR a short correction/update (e.g. "change attendee to Raj", "actually I met Dr. James Patel").

Available HCPs:
{hcp_dir}

{form_ctx}

Rep message: "{user_message}"

CRITICAL FIELD DISTINCTIONS:
- materials_shared: ONLY printed/digital items — brochures, reports, studies, slides, PDFs
- samples_distributed: ONLY physical drug/product samples — e.g. "20 packs CardioPlus 50mg"
  NEVER mix these two fields.

Return ONLY valid JSON. For fields not mentioned or not changing, return "":
{{
  "hcp_name": "",
  "attendees": "",
  "interaction_type": "",
  "topics_discussed": "",
  "materials_shared": "",
  "samples_distributed": "",
  "outcomes": "",
  "follow_up_actions": "",
  "sentiment_score": null,
  "sentiment_label": "",
  "products_discussed": [],
  "key_messages": [],
  "objections": [],
  "summary": "",
  "reply": ""
}}

Rules:
- Only populate fields that the rep explicitly mentioned or is correcting
- interaction_type values: in_person | phone | email | virtual | conference
- sentiment_score: 0.15=negative, 0.5=neutral, 0.85=positive (use null if not mentioned)
- attendees: people present OTHER than the HCP
- reply: write a real, natural 1-2 sentence response confirming what you updated/extracted. Be specific about what changed."""

    try:
        resp = llm.invoke(prompt)
        content = resp.content.strip()
        if content.startswith("```"):
            content = content.split("```")[1]
            if content.startswith("json"):
                content = content[4:]
        data = json.loads(content)
        # Rename reply → ai_reply
        data["ai_reply"] = data.pop("reply", "") or f"Got it! I've updated the form based on your input."
        return {"success": True, **data}
    except Exception as e:
        return {"success": False, "error": str(e), "ai_reply": "I had trouble understanding that. Try rephrasing — you can say something like 'change attendee to Raj' or 'I met Dr. James Patel'."}
