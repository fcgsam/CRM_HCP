from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.models import Interaction
from app.schemas import InteractionCreate, InteractionOut, InteractionUpdate

router = APIRouter(prefix="/interactions", tags=["Interactions"])


@router.get("/", response_model=List[InteractionOut])
def list_interactions(
    hcp_id: Optional[int] = None,
    db: Session = Depends(get_db),
):
    q = db.query(Interaction)
    if hcp_id:
        q = q.filter(Interaction.hcp_id == hcp_id)
    return q.order_by(Interaction.created_at.desc()).all()


@router.get("/{interaction_id}", response_model=InteractionOut)
def get_interaction(interaction_id: int, db: Session = Depends(get_db)):
    i = db.query(Interaction).filter(Interaction.id == interaction_id).first()
    if not i:
        raise HTTPException(status_code=404, detail="Interaction not found")
    return i


@router.post("/", response_model=InteractionOut, status_code=201)
def create_interaction(data: InteractionCreate, db: Session = Depends(get_db)):
    interaction = Interaction(**data.model_dump())
    db.add(interaction)
    db.commit()
    db.refresh(interaction)
    return interaction


@router.put("/{interaction_id}", response_model=InteractionOut)
def update_interaction(
    interaction_id: int,
    data: InteractionUpdate,
    db: Session = Depends(get_db),
):
    i = db.query(Interaction).filter(Interaction.id == interaction_id).first()
    if not i:
        raise HTTPException(status_code=404, detail="Interaction not found")
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(i, field, value)
    db.commit()
    db.refresh(i)
    return i


@router.delete("/{interaction_id}", status_code=204)
def delete_interaction(interaction_id: int, db: Session = Depends(get_db)):
    i = db.query(Interaction).filter(Interaction.id == interaction_id).first()
    if not i:
        raise HTTPException(status_code=404, detail="Interaction not found")
    db.delete(i)
    db.commit()
