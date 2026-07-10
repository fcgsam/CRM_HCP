from pydantic import BaseModel
from typing import Optional, List, Any
from datetime import datetime


class HCPBase(BaseModel):
    name: str
    specialty: Optional[str] = None
    institution: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    territory: Optional[str] = None
    npi_number: Optional[str] = None


class HCPCreate(HCPBase):
    pass


class HCPOut(HCPBase):
    id: int
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class InteractionCreate(BaseModel):
    hcp_id: int
    hcp_name: Optional[str] = None
    rep_name: Optional[str] = None
    interaction_type: Optional[str] = "in_person"
    interaction_date: Optional[datetime] = None
    location: Optional[str] = None
    products_discussed: Optional[List[str]] = []
    key_messages: Optional[List[str]] = []
    objections: Optional[List[str]] = []
    outcomes: Optional[List[str]] = []
    follow_up_actions: Optional[List[str]] = []
    sentiment_score: Optional[float] = None
    summary: Optional[str] = None
    raw_notes: Optional[str] = None
    status: Optional[str] = "completed"
    ai_entities: Optional[Any] = None


class InteractionUpdate(BaseModel):
    hcp_name: Optional[str] = None
    rep_name: Optional[str] = None
    interaction_type: Optional[str] = None
    interaction_date: Optional[datetime] = None
    location: Optional[str] = None
    products_discussed: Optional[List[str]] = None
    key_messages: Optional[List[str]] = None
    objections: Optional[List[str]] = None
    outcomes: Optional[List[str]] = None
    follow_up_actions: Optional[List[str]] = None
    sentiment_score: Optional[float] = None
    summary: Optional[str] = None
    raw_notes: Optional[str] = None
    status: Optional[str] = None
    ai_entities: Optional[Any] = None


class InteractionOut(InteractionCreate):
    id: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class ChatMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str


class ChatRequest(BaseModel):
    message: str
    hcp_id: Optional[int] = None
    conversation_history: Optional[List[ChatMessage]] = []


class ChatResponse(BaseModel):
    response: str
    action_taken: Optional[str] = None
    interaction_id: Optional[int] = None
    structured_data: Optional[Any] = None
