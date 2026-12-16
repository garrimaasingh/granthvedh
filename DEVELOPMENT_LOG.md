# Development Log

Chronological record of engineering decisions, completed work and open items
for Granthवेध.

---

## 2026-12-16 - Phase 1 foundation

### Environment discovered

- PostgreSQL **19.0** installed at `D:\PostgreSQL` (service
  `postgresql-x64-19`, data dir `D:\postgresql\data`, port `5432`,
  `scram-sha-256` authentication). `psql` is not on PATH, so tooling uses the
  full path.
- Python 3.14.5, Node 24.14, npm 11.9, Git 2.53 on Windows.

### Completed

- **Git repository** initialized (`main`). Repository-local identity:
  `garrimaasingh <gs1160871@gmail.com>`. The global identity was left
  untouched; no remote or push configured yet.
- **Backend scaffold** with the approved modular layout:
  `api -> services -> repositories -> models`, Pydantic schemas at the edges,
  configuration in `app/core`.
- **PostgreSQL provisioning**: least-privilege role `granthvedh` and databases
  `granthvedh_db` / `granthvedh_test_db` (UTF8, `template0`). Credentials live
  only in `backend/.env` (git-ignored, generated automatically, never printed).
- **SQLAlchemy 2.1 models**: `subjects`, `authors`, `books`, `book_authors`,
  `libraries`, `floors`, `sections`, `racks`, `shelves`, `book_copies`.
- **Alembic migration** `d6270766b36d` (initial catalogue schema), applied to
  PostgreSQL. Verified afterwards: `books.keywords` is `JSONB`, both
  `book_copies` CHECK constraints exist, and the `book_id` / `shelf_id`
  foreign keys are `ON DELETE RESTRICT`.
- **FastAPI CRUD APIs** for books, copies, authors, subjects and the full
  location hierarchy; 19 paths / 46 operations in OpenAPI.
- **Test suite**: 26 tests, all passing against the PostgreSQL test database.
  The suite validates the Alembic migration (downgrade to base, upgrade to
  head) before running, and refuses to touch a database whose name does not
  contain `test`.

### Decisions recorded

- `book_copies.shelf_id` is nullable for initial inventory registration, but a
  database CHECK constraint requires a shelf whenever `status = 'available'`.
- Copy statuses: `available`, `issued`, `reserved`, `processing`, `damaged`,
  `lost`, `withdrawn`; stored as `varchar + CHECK` instead of a native
  PostgreSQL enum so future statuses are ordinary data migrations.
- Availability is derived from copy statuses at query time; it is never stored.
- ILIKE search approved for Phase 1; PostgreSQL full-text and semantic search
  come with the retrieval phase.

### Known limitations / open items

- No authentication or authorization yet (planned for the integration phase);
  all Phase 1 endpoints are open.
- Frontend not started yet (React + TypeScript + Vite + Tailwind is next).
- Starlette's test client emits a deprecation warning about `httpx` (suggests
  `httpx2`); tests pass, revisit when the ecosystem settles.
- ILIKE search does not escape `%` / `_` wildcards from user input yet.
- Docker/Docker Compose not installed on this machine; deployment files come
  later.
