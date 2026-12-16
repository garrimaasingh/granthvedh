# Granthवेध

**AI-powered intelligent book recommendation and localization system** for
university students: syllabus-aware discovery of the books that are actually
suitable for what a student needs to learn, with physical library localization
and evidence-grounded assistance.

Granthवेध is an academic discovery layer for a library catalogue, not a
replacement for a Library Management System.

## Status

Phase 1 (foundation): book catalogue, authors, subjects, physical copies and
the library location hierarchy, exposed through a FastAPI backend.

Later phases add syllabus intelligence, content indexing, the recommendation
engine, RAG assistance, digital resource discovery and 3D localization.

## Technology stack

- **Backend:** Python, FastAPI, SQLAlchemy 2, Alembic, Pydantic v2
- **Database:** PostgreSQL (source of truth)
- **Frontend (upcoming):** React, TypeScript, Vite, Tailwind CSS
- **AI layer (later phases):** Sentence Transformers, FAISS, Ollama

## Repository layout

```text
granthvedh/
├── backend/
│   ├── app/
│   │   ├── api/          # FastAPI routers and dependencies
│   │   ├── core/         # configuration and domain exceptions
│   │   ├── db/           # engine, session, declarative base
│   │   ├── models/       # SQLAlchemy ORM models
│   │   ├── repositories/ # data access
│   │   ├── schemas/      # Pydantic request/response contracts
│   │   └── services/     # business logic
│   ├── migrations/       # Alembic revisions
│   └── tests/            # Pytest suite
├── docs/                 # architecture, database, API and report documents
├── data/                 # syllabus and authorized book content (later phases)
├── DEVELOPMENT_LOG.md
└── README.md
```

## Backend quick start

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
Copy-Item .env.example .env   # then fill in DATABASE_URL / TEST_DATABASE_URL
alembic upgrade head
uvicorn app.main:app --reload
```

API documentation is served at `http://127.0.0.1:8000/docs` once the backend
is running.

## Database setup (PostgreSQL)

Create the application role and databases once, using the `postgres`
superuser:

```sql
CREATE ROLE granthvedh WITH LOGIN PASSWORD 'your-strong-password';
CREATE DATABASE granthvedh_db      WITH OWNER granthvedh ENCODING 'UTF8' TEMPLATE template0;
CREATE DATABASE granthvedh_test_db WITH OWNER granthvedh ENCODING 'UTF8' TEMPLATE template0;
```

Then put the connection strings in `backend/.env` (never committed):

```dotenv
DATABASE_URL=postgresql+psycopg://granthvedh:PASSWORD@localhost:5432/granthvedh_db
TEST_DATABASE_URL=postgresql+psycopg://granthvedh:PASSWORD@localhost:5432/granthvedh_test_db
```

## Tests

```powershell
cd backend
python -m pytest
```

The suite runs against `TEST_DATABASE_URL`; it refuses to run destructive
setup against a database whose name does not look like a test database.

## Documentation

- `docs/database/schema.md` - approved schema and design decisions
- `docs/architecture/backend.md` - backend layering and principles
- `docs/api/endpoints.md` - REST API surface
- `docs/report/MINOR_PROJECT_REPORT.md` - academic report (in progress)
- `DEVELOPMENT_LOG.md` - chronological development record
