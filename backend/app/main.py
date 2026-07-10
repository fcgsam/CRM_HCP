from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import Base, engine
from app.routers import hcp, interactions, chat, agent_tools
from app.models import HCP, Interaction  # noqa: F401 – ensure models are registered

# Create all tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="AI-First CRM – HCP Module",
    description="LangGraph-powered CRM for life science field reps",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(hcp.router)
app.include_router(interactions.router)
app.include_router(chat.router)
app.include_router(agent_tools.router)


@app.get("/")
def root():
    return {"status": "ok", "message": "AI-First CRM HCP API"}


@app.get("/health")
def health():
    return {"status": "healthy"}
