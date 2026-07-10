# AI-First CRM – HCP Module

A LangGraph-powered CRM for life science field representatives to log and manage interactions with Healthcare Professionals (HCPs).

## Stack

| Layer | Tech |
|---|---|
| Frontend | React 19 + Redux Toolkit + Vite |
| Backend | Python FastAPI |
| AI Agent | LangGraph + LangChain |
| LLM | Groq – `llama-3.3-70b-versatile` |
| Database | PostgreSQL (SQLAlchemy ORM) |
| Font | Google Inter |

---

## Features

### Log Interaction (Split View)
- Left panel: structured form with all interaction fields
- Right panel: AI chat that extracts data from natural language and fills the form
- Chat supports both full descriptions AND corrections ("change attendee to Raj", "I met Dr. James Patel instead")
- User controls sentiment via radio buttons — their selection overrides AI inference
- Clicking **Log Interaction** saves to DB via the LangGraph `log_interaction` tool

### Interaction History
- Filterable by HCP (URL-driven: `/history?hcp=<id>`)
- Expandable cards showing summary, products, objections, outcomes, follow-ups
- Edit modal with clean field labels, tag-based list editing, and sentiment radio
- Delete with confirmation

### HCP Directory
- Card grid of all HCPs with visit count and last visit date
- Search by name/specialty/institution
- Add HCP modal
- "View History" links directly to that HCP's filtered history

---

## LangGraph Tools (5)

| # | Tool | Description |
|---|---|---|
| 1 | `log_interaction` | Captures raw notes, uses LLM for entity extraction + summarization. Honors user-selected sentiment. |
| 2 | `edit_interaction` | Modifies any field of a logged interaction. Re-summarizes if raw_notes changed. |
| 3 | `get_hcp_profile` | Fetches HCP profile + last 5 interactions for pre-visit briefing. |
| 4 | `analyze_sentiment` | LLM-based sentiment scoring with engagement level and coaching advice. |
| 5 | `suggest_follow_up` | Generates AI next-best-action recommendations based on interaction history. |

---

## Setup

### Prerequisites
- Python 3.11+
- Node.js 18+
- PostgreSQL running locally
- Groq API key from https://console.groq.com

### Backend

```bash
cd crm-hcp/backend

python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # Mac/Linux

pip install -r requirements.txt

# Configure
copy .env.example .env
# Edit .env — set GROQ_API_KEY and DATABASE_URL

# Start server (auto-creates tables)
uvicorn app.main:app --reload --port 8000

# Seed sample HCPs (separate terminal, venv active)
python seed.py
```

### Frontend

```bash
cd crm-hcp/frontend
npm install
npm run dev
```

Open http://localhost:5173

---

## Project Structure

```
crm-hcp/
├── backend/
│   ├── app/
│   │   ├── agent/
│   │   │   ├── graph.py        # LangGraph ReAct agent + extract_form_data
│   │   │   └── tools.py        # 5 LangGraph tools
│   │   ├── routers/
│   │   │   ├── hcp.py
│   │   │   ├── interactions.py
│   │   │   ├── chat.py         # /chat/ and /chat/extract endpoints
│   │   │   └── agent_tools.py  # Direct tool REST endpoints
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   └── main.py
│   ├── seed.py
│   └── requirements.txt
└── frontend/
    └── src/
        ├── store/              # Redux slices (hcps, interactions, chat, ui)
        ├── components/
        │   ├── LogForm.jsx     # Structured form (receives shared state)
        │   ├── ChatPanel.jsx   # AI chat → fills form via /chat/extract
        │   ├── EditInteractionModal.jsx
        │   ├── SentimentBadge.jsx
        │   └── Layout.jsx
        ├── pages/
        │   ├── LogInteractionPage.jsx      # Split view host
        │   ├── InteractionHistoryPage.jsx  # URL-filtered history
        │   └── HCPDirectoryPage.jsx
        └── api/                # Axios instance
```

## API Endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/hcps/` | List HCPs |
| POST | `/hcps/` | Create HCP |
| GET | `/interactions/` | List interactions (optional `?hcp_id=`) |
| POST | `/interactions/` | Create interaction |
| PUT | `/interactions/{id}` | Update interaction |
| DELETE | `/interactions/{id}` | Delete interaction |
| POST | `/chat/` | Full LangGraph agent chat |
| POST | `/chat/extract` | Extract form fields from text (no DB save) |
| POST | `/tools/log-interaction` | Direct tool: log |
| POST | `/tools/edit-interaction` | Direct tool: edit |
| GET | `/tools/hcp-profile/{id}` | Direct tool: get profile |
| POST | `/tools/analyze-sentiment` | Direct tool: sentiment |
| POST | `/tools/suggest-follow-up` | Direct tool: follow-up |
