from sqlalchemy import Column, Integer, String, Text, DateTime, Float, JSON, Enum
from sqlalchemy.sql import func
from app.database import Base
import enum


class InteractionType(str, enum.Enum):
    in_person = "in_person"
    phone = "phone"
    email = "email"
    virtual = "virtual"
    conference = "conference"


class InteractionStatus(str, enum.Enum):
    draft = "draft"
    completed = "completed"
    follow_up_needed = "follow_up_needed"


class HCP(Base):
    __tablename__ = "hcps"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    specialty = Column(String(255))
    institution = Column(String(255))
    email = Column(String(255))
    phone = Column(String(50))
    territory = Column(String(100))
    npi_number = Column(String(20))
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class Interaction(Base):
    __tablename__ = "interactions"

    id = Column(Integer, primary_key=True, index=True)
    hcp_id = Column(Integer, nullable=False)
    hcp_name = Column(String(255))
    rep_name = Column(String(255))
    interaction_type = Column(String(50))
    interaction_date = Column(DateTime(timezone=True))
    location = Column(String(255))
    products_discussed = Column(JSON)  # list of product names
    key_messages = Column(JSON)        # list of messages delivered
    objections = Column(JSON)          # list of objections raised
    outcomes = Column(JSON)            # list of outcomes/commitments
    follow_up_actions = Column(JSON)   # list of follow-up tasks
    sentiment_score = Column(Float)    # 0.0 - 1.0
    summary = Column(Text)
    raw_notes = Column(Text)
    status = Column(String(50), default="completed")
    ai_entities = Column(JSON)         # extracted entities by LLM
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
