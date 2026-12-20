# Granthवेध

**AI-powered intelligent book recommendation and localization system** for
university students: syllabus-aware discovery of the books that are actually
suitable for what a student needs to learn, with physical library localization
and evidence-grounded assistance.

Granthवेध is an academic discovery layer for a library catalogue, not a
replacement for a Library Management System.

## Status

Phase 1 (foundation): book catalogue, authors, subjects, physical copies and
the library location hierarchy, exposed through a FastAPI backend and consumed
by the React student catalogue interface (search, availability, physical
location).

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
├── frontend/
│   └── src/
│       ├── components/   # books, search and shared UI components
│       ├── hooks/        # data fetching hooks
│       ├── layouts/      # application shell
│       ├── pages/        # catalogue and book detail
│       ├── services/     # typed API client
│       └── types/        # API contract types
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

## Frontend quick start

```powershell
cd frontend
npm install
Copy-Item .env.example .env   # VITE_API_BASE_URL, defaults to the local backend
npm run dev                  # http://localhost:5173
```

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

Backend:

```powershell
cd backend
python -m pytest
```

The suite runs against `TEST_DATABASE_URL`; it refuses to run destructive
setup against a database whose name does not look like a test database.

Frontend:

```powershell
cd frontend
npm test
```

Optional live integration check (requires the backend running with data):

```powershell
$env:VITE_RUN_INTEGRATION = "1"; npm test -- books.integration
```

## Documentation

- `docs/database/schema.md` - approved schema and design decisions
- `docs/architecture/backend.md` - backend layering and principles
- `docs/architecture/frontend.md` - frontend structure, data flow and testing
- `docs/api/endpoints.md` - REST API surface
- `docs/report/MINOR_PROJECT_REPORT.md` - academic report (in progress)
- `DEVELOPMENT_LOG.md` - chronological development record
