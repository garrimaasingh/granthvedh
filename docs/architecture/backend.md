# Backend Architecture - Phase 1

## Layering

```text
HTTP request
    |
    v
api/v1/endpoints/*.py        routing + request/response contracts
    |
    v
services/*.py               business rules, transactions
    |
    v
repositories/*.py           data access (queries only)
    |
    v
models/*.py                 SQLAlchemy ORM mapping
    |
    v
PostgreSQL
```

Rules:

- Endpoints never write SQL; they call a service.
- Services never build SQLAlchemy statements; they use repositories.
- Repositories never commit transactions; services own the unit of work.
- Pydantic schemas are the only objects crossing the API boundary.

## Directory layout

```text
backend/
├── app/
│   ├── main.py                  # app factory, CORS, routers, error handlers
│   ├── core/
│   │   ├── config.py            # pydantic-settings (reads backend/.env)
│   │   └── exceptions.py        # DomainError, NotFoundError, ConflictError...
│   ├── db/
│   │   ├── base.py              # DeclarativeBase + UUID/timestamp mixins
│   │   ├── session.py           # engine + SessionLocal
│   │   └── transactions.py      # commit_or_conflict()
│   ├── models/                  # book, author, subject, library, book_copy, enums
│   ├── schemas/                 # Pydantic request/response contracts
│   ├── repositories/            # book, author, subject, copy, location
│   ├── services/                # book, author, subject, location
│   └── api/
│       ├── deps.py              # get_db dependency
│       ├── error_handlers.py    # consistent error envelope
│       └── v1/
│           ├── router.py
│           └── endpoints/       # health, books, copies, authors, subjects,
│                                # libraries, locations
├── migrations/                  # Alembic (env.py reads DATABASE_URL)
├── tests/
├── alembic.ini
├── pytest.ini
├── requirements.txt
└── requirements-dev.txt
```

## Configuration

`app/core/config.py` loads `backend/.env` with `pydantic-settings`:

- `DATABASE_URL` - PostgreSQL URL (`postgresql+psycopg://...`), required.
- `TEST_DATABASE_URL` - separate database used by the test suite.
- `CORS_ORIGINS` - comma-separated allowed frontend origins.
- `API_V1_PREFIX`, `APP_ENV`, `APP_NAME` - optional overrides.

Secrets are never hardcoded and `.env` is git-ignored.

## Error handling

Domain errors (`DomainError` subclasses) carry an HTTP status, a stable machine
code and a human message. The response envelope is:

```json
{ "error": { "code": "BOOK_HAS_COPIES", "message": "The book still has physical copies; remove or reassign them first" } }
```

Unhandled `IntegrityError`s are mapped to a generic `409 DATA_CONFLICT` without
leaking SQL details. Request-validation failures keep FastAPI's standard
`422` response with field-level details.

## Transaction handling

- Services call `commit_or_conflict()`, which commits and converts constraint
  violations into a domain `ConflictError`.
- The `get_db` dependency rolls back on any exception and always closes the
  session.

## Testing strategy

- Pytest + FastAPI TestClient.
- The session-scoped fixture runs the real Alembic migration against
  `TEST_DATABASE_URL` (downgrade to base, upgrade to head) before any test.
- Every test runs with a clean database (rows deleted in reverse FK order).
- Destructive tests are refused unless the PostgreSQL database name contains
  `test`.

## Deferred by design

- Authentication/authorization (integration phase).
- Full-text and semantic retrieval, recommendation engine, RAG, 3D - all later
  phases; none is stubbed with fake responses.
