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

---

## 2026-12-17 - Frontend increment: student catalogue UI

### Completed

- React 19.3 + TypeScript 7 + Vite 8 + Tailwind CSS 4 application scaffolded
  in `frontend/`.
- Typed API layer (`types/api.ts`, `services/api.ts`, `services/books.ts`)
  mirroring the FastAPI contracts; base URL from `VITE_API_BASE_URL` in
  `frontend/.env` (git-ignored, `.env.example` committed).
- Reusable component architecture: books (BookCard, BookCover,
  AvailabilityBadge, StatusBadge, CopyLocation), search (SearchBar, FilterBar)
  and UI (Button, Chip, EmptyState, ErrorState, Skeleton, Pagination).
- Student catalogue: debounced search (title/author/ISBN), subject filter,
  availability filter and pagination.
- Book detail: metadata, authors, availability summary, per-copy status and
  the full physical location path.
- Loading skeletons, empty states and typed error states with retry; FastAPI
  validation errors are normalized in the API client.
- Frontend tests: 13 Vitest + React Testing Library tests pass; the production
  build (`tsc --noEmit` + `vite build`) passes.
- Live integration verification: 3 opt-in tests against the running FastAPI
  backend and PostgreSQL; the Vite dev server served the app shell (HTTP 200).
- Demo catalogue records seeded into the local dev database through the API
  (2 books, 4 copies, 1 library hierarchy) for manual UI exploration.

### Decisions

- No global state library: page state plus small data-fetching hooks with
  AbortController are sufficient at this scale.
- `ApiError` normalizes both backend error shapes (domain envelope and
  FastAPI 422) so pages handle errors uniformly.
- Warm-paper editorial design system with Tailwind v4 `@theme` tokens instead
  of a generic dashboard look.

### Known limitations / open items

- No librarian/admin UI yet; the catalogue is read-only for students.
- No authentication (backend endpoints are open in this phase).
- ILIKE wildcard characters in search input are not escaped yet.
- Starlette test client still warns about `httpx` (suggests `httpx2`).

---

## 2026-12-20 - Admin frontend, increment 1: foundation, authors and subjects

### Completed

- API client now serializes JSON bodies for POST/PATCH/DELETE requests;
  `toApiError` moved into `services/api.ts` so UI code does not depend on hooks.
- New domain services: `authors.ts`, `subjects.ts`, `copies.ts`, `locations.ts`
  (full Library -> Shelf hierarchy); `books.ts` extended with create, update,
  delete, copy listing and copy registration. `listSubjects` moved to
  `subjects.ts`.
- Generic `useApiQuery` hook (loading / error / reload with request abort).
- Admin shell: `/admin`, `/admin/authors`, `/admin/subjects` routes and a
  "Librarian" navigation entry.
- Shared admin components: AdminPageHeader, FeedbackBanner, ConfirmDialog,
  FormField and input primitives.
- Authors and Subjects managers: create, edit, delete with confirmation and
  API error feedback (409 conflicts such as duplicate names or "author in use"
  are shown in context).
- Frontend tests now 18 passing (JSON body serialization plus four admin
  author-flow tests); production build passes.

### Notes

- No backend, schema or migration changes were required: the admin UI writes
  exclusively through the existing FastAPI endpoints into PostgreSQL.
- Next increments: books manager, physical copies manager, library locations
  manager, then documentation of the complete admin flow.
---

## 2026-12-20 - Admin frontend, increment 2: books manager

### Completed

- Books admin: searchable, paginated list (`/admin/books`) with edit and
  guarded delete; a book that still has copies returns the backend 409
  `BOOK_HAS_COPIES` and is shown as an error banner.
- Book form (`/admin/books/new`, `/admin/books/:bookId/edit`): all catalogue
  fields, subject select, ordered multi-author picker, comma-separated
  keywords, client-side title/year validation and API error feedback
  (duplicate ISBN, validation, not found).
- Admin home now links the Books manager; routes added under `/admin/books`.
- Frontend tests: 21 passing (three new book-form tests: required title,
  successful create + navigation, API conflict).
- Production build passes.

### Notes

- The list reuses the public catalogue hook, so availability counts come from
  the derived PostgreSQL data rather than client-side counting.
- All writes go through the existing FastAPI endpoints; no schema changes.
- Next increments: physical copies manager, library locations manager.
---

## 2026-12-20 - Admin frontend, increment 3: physical copies and library locations

### Completed

- Copies manager per book (`/admin/books/:bookId/copies`): register, edit and
  delete physical copies with accession number, shelf, status (all seven
  states), condition and notes; the book's availability refreshes after every
  change.
- The "available requires a shelf" rule is enforced in the form and by the
  backend/DB; tests cover both the blocked and the valid submission.
- Shelf picker flattens the location hierarchy into readable paths.
- Library locations manager (`/admin/locations`): drill-down
  Library -> Section -> Rack -> Shelf with create, edit and guarded delete at
  every level.
- Admin home now links Books, Authors, Subjects and Library locations.
- Frontend tests: 23 passing (2 new copy-form tests); 3 live integration tests
  pass against the running FastAPI + PostgreSQL stack; production build passes.

### Decisions

- The library is single-floor: the Floor table stays in the database (approved
  schema, migration untouched), but the librarian UI hides it. The library's
  one floor is reused, and a "Ground Floor" is created only if a library has
  none. If the physical library ever gains floors, the UI can expose them
  without a schema change.
- Accession numbers are immutable after creation, matching the backend update
  schema.
- Copies are managed under their book rather than as a standalone list, which
  keeps the book-copy relationship explicit.

### Notes

- No backend, schema or migration changes were required.
- Remaining: CSV/Excel bulk import (architecture prepared), authentication
  (later phase) and final documentation of the admin flow.