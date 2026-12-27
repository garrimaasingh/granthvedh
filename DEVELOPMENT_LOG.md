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
---

## 2026-12-20 - Phase 2 increment 1 (backend): academic structure

### Completed

- Sample syllabus received from the user (RGPV, Information Technology,
  V-Semester PDF covering several subjects) and stored at
  `data/syllabus/rgpv_it_sem5.pdf` for extraction development.
- New models and tables: `universities`, `programs`, `branches`, `semesters`
  (cascading FKs, codes unique per parent, semester number CHECK 1-12).
- Alembic migration `fa22f3a2f75c` generated against PostgreSQL and applied.
- Pydantic schemas, repository, service and 21 REST endpoints
  (`/universities`, `/universities/{id}/programs`, `/programs/{id}/branches`,
  `/branches/{id}/semesters` plus PATCH/DELETE by id).
- 5 new API tests; backend suite now 31 passing.

### Observations

- The sample PDF contains multiple subjects in one file (OS, Networks,
  electives, lab). The syllabus document model planned for increment 2 assumes
  one document -> one subject, so this needs a design decision (e.g. one
  uploaded file producing several subject sections, or checksum uniqueness per
  subject).

### Next

- Academic structure admin UI, then syllabus upload/extraction (increment 2).
---

## 2026-12-20 - Phase 2 increment 1 (frontend): academic structure manager

### Completed

- Admin page `/admin/academic`: drill-down University -> Program -> Branch ->
  Semester with create, edit and guarded delete at every level.
- Typed academic service layer (`services/academic.ts`) and four reusable
  forms (`AcademicForms.tsx`); the librarian workspace links the new manager.
- 2 new page tests (list + create flows); frontend suite now 25 passing and
  the production build passes.

### Next

- Syllabus document upload/extraction (increment 2), including the
  multi-subject PDF design decision.
---

## 2026-12-20 - Phase 2 increment 2 (backend): syllabus upload, storage and extraction

### Completed

- `syllabus_documents` table (migration `17aa96a2877e`): file-level record
  linked to a semester (RESTRICT), with checksum UNIQUE, storage path, size,
  page count, status, extraction method and error message.
- PDF upload API with magic-byte validation, configurable size limit (20 MB),
  SHA-256 duplicate detection, and storage under `data/syllabus`
  (`SYLLABUS_STORAGE_DIR`).
- PyMuPDF extraction (page text, scanned-page detection, page-level raw
  artifact in `data/processed/syllabus/<id>.json`), run through a background
  worker so the request is not blocked.
- Endpoints: upload, list/filter, get, download, process, delete.
- 6 new tests; backend suite now 37 passing. The real RGPV sample extracts
  text from all 17 pages (no images, so no OCR needed).

### Decisions

- The document record is file-level (no subject FK): the sample PDF covers
  several subjects, so subject sections will reference the document in the
  next increment instead of forcing one subject per file.
- OCR is not installed; pages that need it are flagged and the document is
  marked failed only when no page has extractable text.

### Next

- Syllabus admin UI (upload + status), then parsing into subject sections,
  units and topics with the review/verification workflow.
---

## 2026-12-20 - Phase 2 increment 2 (frontend): syllabus document manager

### Completed

- Admin page `/admin/syllabus`: upload a syllabus PDF (title, semester
  picker, file), list documents with status badges, page count, extraction
  method and error messages, queue text extraction, download the stored PDF
  and delete with confirmation.
- Automatic list refresh while any document is processing.
- `services/syllabus.ts` plus multipart support in the API client
  (`FormData` bodies are sent without forcing a JSON content type).
- `useSemesterOptions` flattens University -> Program -> Branch -> Semester
  into labelled options.
- 3 new page tests; frontend suite now 28 passing, production build passes.

### Next

- Parsing the extracted text into subject sections, units and topics, and the
  review/verification workflow.
---

## 2026-12-20 - Phase 2 increment 3 (backend): structured syllabus parsing

### Completed

- Tables `syllabus_sections` (subject link per document, draft/verified
  status), `syllabus_units` and `syllabus_topics` (migration `0abb9fbb0107`).
- Heuristic parser (`syllabus_parser.py`): detects subject headings
  (including elective/lab prefixes), unit headings in roman or decimal form,
  splits topics on commas/semicolons while preserving parenthesised lists, and
  stops at references / course outcomes so they do not leak into the last
  unit.
- `POST /syllabus-documents/{id}/parse` and
  `GET /syllabus-documents/{id}/sections` (nested units and topics).
  Re-parsing replaces drafts but is refused once sections are verified.
- 5 new tests (parser unit tests + parse API); backend suite now 42 passing.

### Validation on the real syllabus

`rgpv_it_sem5.pdf` parses into 9 subject sections (OS, Networks, three
departmental electives, three open electives, Advanced Java Lab), each with 5
units and topic lists (e.g. Operating Systems: 9/12/15/11/13 topics).

### Next

- Review/verification workflow: assign a section to a Subject, edit units and
  topics, verify a section (UI + endpoints).
---

## 2026-12-20 - Phase 2 increment 4 (backend): review and verification workflow

### Completed

- Section/unit/topic editing endpoints: assign a subject to a parsed section,
  add/update/delete units and topics, delete draft sections.
- Verification: a section can be verified only when it has a subject and at
  least one unit; verification timestamps the section and marks the document
  verified once every section is verified.
- Verified sections are read-only (409 `SYLLABUS_SECTION_VERIFIED`) and
  re-parsing a document with verified sections is refused.
- 1 new end-to-end API test (review -> verify -> lock); backend suite now 43
  passing.

### Next

- Frontend review screen for sections, units and topics, then the student
  syllabus viewer.
---

## 2026-12-20 - Phase 2 increment 5 (frontend): syllabus review screen

### Completed

- `/admin/syllabus/:documentId/review`: per-section review cards with subject
  assignment, unit and topic lists, inline add/remove for units and topics,
  section verification and guarded section deletion.
- Verified sections render read-only; the verify action is disabled until a
  subject is assigned.
- "Review structure" action added to the syllabus document list.
- 2 new page tests; frontend suite now 30 passing; production build passes.

### Next

- Student syllabus viewer, then bulk import / remaining Phase 2 polish.
---

## 2026-12-20 - Phase 2 increment 6: student syllabus viewer

### Completed

- `GET /syllabus-sections` with `subject_id`, `semester_id` and `status`
  filters (verified by default), used by the student viewer. Covered by the
  existing review/verify API test (43 backend tests passing).
- Student page `/syllabus` with semester and subject filters, reading verified
  sections with their units and topics; "Syllabus" link added to the header.
- Frontend production build passes and the frontend suite is now 32 tests,
  including dedicated viewer tests (rendering and empty state).

### Notes

- The viewer only shows verified sections, so draft or unreviewed extraction
  is never presented as authoritative.
---

## 2026-12-20 - Increment: CSV bulk book import

### Completed

- `POST /books/import` (multipart CSV): columns title (required), subtitle,
  isbn, publisher, edition, publication_year, language, description,
  keywords (;), subject (existing name) and authors (; existing names).
  Rows import independently; failures are reported with spreadsheet row
  numbers, and the response does not hide partial success.
- Librarian import screen `/admin/books/import` with result summary and a
  per-row failure table, linked from the books manager.
- 2 new backend tests (45 passing); frontend build passes and the 32 existing
  tests remain green.

### Notes

- CSV only for now; Excel (.xlsx) can be added later with the same endpoint
  by reading the sheet with openpyxl. The import UI still needs a dedicated
  frontend test.
---

## 2026-12-20 - Android packaging (Capacitor)

- React app wrapped with Capacitor (`@capacitor/core|android|cli`), app id
  `com.granthvedh.app`, web dir `dist`.
- Debug APK built: `frontend/android/app/build/outputs/apk/debug/app-debug.apk`
  (4.65 MB) with the installed Android SDK (platforms up to 37, Java 21).
- Cleartext HTTP enabled for local development (the packaged app calls the LAN
  FastAPI URL); production should use HTTPS.
- Workaround: the JVM cannot handle the Devanagari project path, so the build
  runs through an NTFS junction `D:\granthvedh_ascii` -> `D:\Granthवेध`.
- Pending: app icon/splash, release signing, HTTPS backend, and documentation
  of install steps.
