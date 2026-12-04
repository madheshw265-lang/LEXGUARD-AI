# LexGuard AI — Multi-Agent Regulatory Conflict & Compliance Engineering System

LexGuard AI is a LegalTech platform that analyzes proposed software product features against uploaded statutory corpora, detects cross-jurisdictional legal conflicts, engineers compliant technical architectures, enforces mandatory statutory rights, and simulates regulatory amendments with automatic re-evaluation.

> **Disclaimer:** LexGuard AI generates compliance-engineering drafts for informational and technical planning purposes. It does not provide formal legal counsel, legal opinions, or guaranteed regulatory compliance. All conclusions require review by qualified legal professionals.

## Architecture

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Lucide React, Recharts (`frontend/`)
- **Backend:** Python, FastAPI, Pydantic, SQLAlchemy (SQLite default, MySQL-ready), ReportLab (`backend/`)
- **Multi-Agent & RAG:** LangGraph (6 specialized agents), LangChain, FAISS, Sentence Transformers (`all-MiniLM-L6-v2`), PyMuPDF, Google Gemini API (optional, with deterministic corpus-grounded fallback)

## Quick Start

### 1. Backend
```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### 3. Run Tests
```bash
cd backend
.venv\Scripts\pytest.exe -v
```
