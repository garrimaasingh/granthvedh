# CHAPTER 10

## DATABASE DESIGN

### 10.1 Overview

The database is PostgreSQL 19, accessed through SQLAlchemy 2.1 and versioned by four Alembic migrations. A live inspection of the development database shows 18 application tables (plus Alembic's version table). Tables are grouped into four domains.

### 10.2 Catalogue Domain

- **subjects** (PK id; UNIQUE name, code): academic classification of books.
- **authors** (PK id; UNIQUE name): author records.
- **books** (PK id; UNIQUE isbn; FK subject_id → subjects ON DELETE SET NULL): title, subtitle, publisher, edition, publication year (CHECK 1000-2100), description, language, cover URL, keywords (JSONB on PostgreSQL), subject.
- **book_authors** (PK book_id + author_id; FK book_id → books CASCADE; FK author_id → authors RESTRICT; author_order): explicit association object storing author order.

### 10.3 Library Location Domain

- **libraries** (PK id; UNIQUE code)
- **floors** (PK id; FK library_id → libraries CASCADE; UNIQUE(library_id, level))
- **sections** (PK id; FK floor_id → floors CASCADE; UNIQUE(floor_id, name))
- **racks** (PK id; FK section_id → sections CASCADE; UNIQUE(section_id, code))
- **shelves** (PK id; FK rack_id → racks CASCADE; UNIQUE(rack_id, code); CHECK capacity > 0)

### 10.4 Copies

**book_copies** (PK id; FK book_id → books RESTRICT; FK shelf_id → shelves RESTRICT, nullable; UNIQUE accession_number; status CHECK among available, issued, reserved, processing, damaged, lost, withdrawn; CHECK status <> 'available' OR shelf_id IS NOT NULL). A book title may have many copies; copies may exist before shelving, but never as available without a shelf.

### 10.5 Academic Structure Domain

- **universities** (PK id; UNIQUE code)
- **programs** (PK id; FK university_id CASCADE; UNIQUE(university_id, code))
- **branches** (PK id; FK program_id CASCADE; UNIQUE(program_id, code))
- **semesters** (PK id; FK branch_id CASCADE; UNIQUE(branch_id, number); CHECK number 1-12)

### 10.6 Syllabus Domain

- **syllabus_documents** (PK id; FK semester_id → semesters RESTRICT; UNIQUE checksum; storage path, size, page count, status, extraction method, error message, processed timestamp).
- **syllabus_sections** (PK id; FK document_id → syllabus_documents CASCADE; FK subject_id → subjects RESTRICT nullable; UNIQUE(document_id, subject_id); title; status draft/verified; verified_at).
- **syllabus_units** (PK id; FK section_id CASCADE; UNIQUE(section_id, number); title, description, position).
- **syllabus_topics** (PK id; FK unit_id CASCADE; FK parent_topic_id → syllabus_topics CASCADE nullable; name, description, position).

### 10.7 Relationships

One book has many copies and many authors through book_authors; one author may write many books. One subject classifies many books; deleting a subject detaches it. One library contains floors, floors contain sections, sections contain racks, racks contain shelves, and shelves hold copies. One university contains programs, programs contain branches, branches contain semesters. One semester owns syllabus documents; one document owns sections; one section owns units; one unit owns topics, which may nest.

### 10.8 Constraints and Deletion Policy

Location levels cascade on delete, but copies protect books and shelves with RESTRICT, so a shelf or book holding copies cannot be deleted accidentally. Author deletion is restricted while books reference the author. Subject deletion only sets book.subject_id to NULL. The database - not only the API - enforces these invariants.

### 10.9 Normalization

The schema is in third normal form for the represented facts. Repetition is removed through separate entities (authors via an association table, copies separate from titles, location levels separate from copies). Availability is intentionally derived from copies rather than stored, avoiding a transitive dependency between a book's availability attribute and its copies. The keywords field is denormalized JSONB deliberately (document-style, indexable with GIN later) and is the only non-relational attribute.

### 10.10 ER Diagram

The entity-relationship diagram in docs/minor_project_report/diagrams/er_diagram.mmd is derived from these models: catalogue (subjects, books, authors, book_authors, book_copies), location (libraries to shelves), academic structure and syllabus. It shows only implemented entities.

# CHAPTER 11

## SYSTEM IMPLEMENTATION

### 11.1 FastAPI Initialization

The application is created by a factory so configuration and routers are composed once:

```python
def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(title=settings.app_name, version="0.1.0")
    app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins_list, ...)
    register_exception_handlers(app)
    app.include_router(api_router, prefix=settings.api_v1_prefix)
    return app
```

The factory pattern keeps tests and production identical except for injected configuration, and the CORS middleware permits the Vite origin during development.

### 11.2 Database Connection

```python
settings = get_settings()
engine = create_engine(settings.database_url, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)
```

The connection string comes exclusively from DATABASE_URL in the environment, satisfying the configuration requirement. pool_pre_ping avoids stale connections; expire_on_commit=False keeps objects usable for response serialization after a commit. Request sessions are opened and closed by a dependency that rolls back on exceptions.

### 11.3 SQLAlchemy Models

```python
class BookCopy(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "book_copies"
    book_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("books.id", ondelete="RESTRICT"), index=True)
    shelf_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("shelves.id", ondelete="RESTRICT"), index=True)
    accession_number: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    status: Mapped[BookCopyStatus] = mapped_column(book_copy_status_type, default=BookCopyStatus.PROCESSING)
```

The model expresses the separation between a title and its copies. Mixins supply UUID primary keys and timestamps; the status is stored as varchar with a CHECK constraint rather than a native enum so that future statuses are ordinary data migrations.

### 11.4 API Routes

```python
@router.get("", response_model=Page[BookListItem])
def list_books(q: str | None = None, available_only: bool = False,
               page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100), ...):
    items, total = BookService(db).list_books(...)
    return Page(items=items, total=total, page=page, page_size=page_size)
```

Routers stay thin: they validate input through annotations, call one service method and return a typed response. Pagination bounds are enforced declaratively.

### 11.5 Pydantic Validation

```python
class BookCopyCreate(BaseModel):
    accession_number: str = Field(min_length=1, max_length=50)
    shelf_id: UUID | None = None
    status: BookCopyStatus = BookCopyStatus.PROCESSING

    @model_validator(mode="after")
    def available_requires_shelf(self) -> "BookCopyCreate":
        if self.status is BookCopyStatus.AVAILABLE and self.shelf_id is None:
            raise ValueError("A copy must have a shelf assigned before it can be marked available")
        return self
```

Validation is layered: the schema rejects structurally invalid requests (HTTP 422), the service enforces state-dependent rules (for example a status change when a shelf already exists), and the database CHECK is the final invariant.

### 11.6 React Components

```tsx
export function BookCard({ book }: BookCardProps) {
  return (
    <article className="group h-full rounded-sm border border-paper-200 bg-paper-100/70 p-4 ...">
      <Link to={`/books/${book.id}`} className="flex h-full flex-col gap-4 ...">
        <BookCover title={book.title} coverImageUrl={book.cover_image_url} />
        <h3 className="font-display text-lg ...">{book.title}</h3>
        <p className="text-sm text-ink-500">{formatAuthors(book.authors)}</p>
        <AvailabilityBadge available={book.available_copies} total={book.total_copies} />
      </Link>
    </article>
  )
}
```

Components are presentation-focused and receive typed props; availability is displayed from backend-derived values rather than recomputed on the client.

### 11.7 API Integration

```ts
export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const response = await fetch(`${getApiBaseUrl()}${path}`, { ...init, headers })
  if (!response.ok) {
    const { code, message } = parseErrorPayload(response.status, body)
    throw new ApiError(response.status, code, message)
  }
  return body as T
}
```

A single client normalizes both backend error shapes (domain envelope and FastAPI 422 details) into a typed ApiError, so every page handles errors uniformly. The base URL is read at request time, enabling the runtime server setting.

### 11.8 Capacitor Configuration

```ts
const config: CapacitorConfig = {
  appId: 'com.granthvedh.app',
  appName: 'Granthवेध',
  webDir: 'dist',
}
```

The Android project is a native shell around the production web build copied from dist; it does not depend on the Vite development server. Cleartext HTTP is enabled only for local development, and the application supports runtime configuration of the API address.

# CHAPTER 12

## USER INTERFACE DESIGN

### 12.1 Design Language

The interface uses a warm paper background, deep forest-green surfaces, brass accents and a serif display face for headings - an academic, editorial identity rather than a generic dashboard. Hierarchy is carried by typography and hairline borders instead of heavy shadows.

### 12.2 Student Interface

The catalogue page presents a hero search area (title, author or ISBN), subject and availability filters, a responsive card grid with availability per book, and pagination. The book detail page shows bibliographic metadata, ordered authors, derived availability, keywords and each copy with its status and full location path, plus a link to the library map. The syllabus page lists verified sections only. The map page renders sections, racks and shelves schematically and highlights a requested shelf.

### 12.3 Librarian Interface

The librarian workspace groups managers for books, copies, authors, subjects, locations, academic structure, syllabus documents, server settings and CSV import. Each manager follows the same pattern: a form for create/edit, a list with status information, confirmation for deletion, and inline API error feedback.

### 12.4 Responsive and Mobile Behaviour

Layouts stack on small screens, the bottom tab bar (Catalogue, Syllabus, Map, Librarian) appears on mobile, and the tab bar respects safe-area insets. The Android manifest resizes the layout when the keyboard opens (adjustResize).

# CHAPTER 13

## ALGORITHMS AND METHODOLOGY

### 13.1 Catalogue Search (Implemented)

Search combines literal ILIKE matching over title, subtitle, ISBN, publisher and description with EXISTS subqueries for related subject and author names. Using EXISTS rather than joins avoids duplicate rows when an author or subject matches, so pagination and counting remain correct. Availability filtering uses an EXISTS over copies with status available. Filters are shared by the count and data queries, guaranteeing consistent totals.

### 13.2 Availability Derivation (Implemented)

For each book, total copies is the number of copy rows and available copies is the number whose status equals available. Because availability is computed at query time, it cannot drift from the copy records. The database check guarantees that any available copy has a shelf.

### 13.3 Syllabus Extraction (Implemented)

Upload → validate the %PDF- signature, size limit and SHA-256 checksum → store the file → background worker opens the PDF with PyMuPDF → for each page extract text and detect scanned pages (short text with images) → write a page-level JSON artifact → set status ready_for_review (or failed with an explanation). OCR is not implemented; scanned pages are flagged rather than silently ignored.

### 13.4 Syllabus Parsing (Implemented)

A line-oriented heuristic parser:

```text
for each line of each page:
  if the line matches a subject heading (e.g. IT501 - Operating System):
     close the current unit, start a new section
  else if the line matches a unit heading (Unit I, UNIT -II:, unit 3):
     close the current unit, start a new unit
  else if the line starts a stop section (References, Course Outcomes, ...):
     close the current unit
  else if a unit is open:
     append the line to the unit text
for each closed unit: split text on commas/semicolons outside parentheses into topics
```

On the sample RGPV IT V-Semester syllabus, the parser produced 9 sections of 5 units each. The result is a draft: a librarian assigns the subject, corrects entries and verifies. Verification is blocked without a subject or units, and verified sections become read-only.

### 13.5 Planned Recommendation Model

The design under consideration is an explicit weighted score S = 0.35C + 0.30R + 0.15L + 0.10A + 0.10P, where C is syllabus coverage, R semantic relevance, L learning-level suitability, A accessibility and P preference match, each normalized to [0,1]. These weights are initial assumptions requiring evaluation, and the model is not implemented. The language model would explain rankings, never compute them.

### 13.6 Planned Retrieval-Augmented Answering

Authorized content would be chunked with page metadata, embedded, stored in FAISS, retrieved for a query (hybrid lexical + semantic with rank fusion), passed as context to a local LLM, and the answer's citations validated against the retrieved passages before display, with abstention when evidence is insufficient. This is planned, not implemented.

# CHAPTER 14

## TESTING AND VALIDATION

### 14.1 Strategy

Backend tests use Pytest and FastAPI's TestClient against a dedicated PostgreSQL test database (granthvedh_test_db). Before the session the suite runs the real Alembic migrations (downgrade to base, upgrade to head), so the schema itself is validated. The suite refuses to run destructively against a database whose name does not contain "test". Each test starts from clean tables. Frontend tests use Vitest, React Testing Library and jsdom, mocking service modules to assert rendering and workflow logic. An opt-in integration suite calls the live backend.

### 14.2 Backend Test Coverage (45 tests, all passing)

Representative cases:

- Health check performs a real database round-trip.
- Book creation with multiple ordered authors, duplicate ISBN conflict, invalid publication year, unknown subject.
- Search across title, author and subject; pagination and sorting.
- Copy registration without a shelf; rejection of available without a shelf; location path resolution; duplicate accession; availability counts and available-only filter; delete protection for books with copies.
- Author/subject CRUD, duplicate names, author-in-use deletion, subject deletion detaching books.
- Location hierarchy CRUD, duplicate floor level, shelf/library deletion protection, cascade deletion.
- Academic structure CRUD, duplicates, semester number validation, cascade deletion.
- Syllabus upload validation (non-PDF, duplicate checksum, unknown semester), download, deletion, extraction artifact, parse endpoint, review/verify/lock flow.
- Parser unit tests (sections, electives, topic splitting, empty input).
- CSV import with mixed success and per-row errors, and missing title column.

### 14.3 Frontend Test Coverage (34 tests, all passing; 3 integration tests)

Representative cases: API error normalization (domain, validation, network, JSON body); BookCard content and link; SearchBar input and clear; CataloguePage loading/success/empty/error+retry; BookDetailPage metadata, locations and error; admin author flows (list, create, conflict, delete); book form validation, create and navigation; copy form shelf rule; syllabus admin list/process/upload; review page rendering and subject assignment; academic structure list/create; server configuration precedence.

### 14.4 Android Build Verification

The Capacitor Android project was built with Gradle 9.8 (Java 21, Android SDK) into a debug APK, installed on a physical Android device via adb and launched successfully. Because the JVM cannot resolve the Devanagari project path, the build is executed through an ASCII NTFS junction, which is documented in the development log.

# CHAPTER 15

## RESULTS AND DISCUSSION

### 15.1 Measured Results

At the time of this report: 41 OpenAPI paths are exposed; 18 application tables exist with 4 applied migrations; 45 backend tests and 34 frontend tests pass (plus 3 live integration tests); the production frontend build succeeds; the debug APK builds, installs and runs on a physical device. On the RGPV sample syllabus, extraction read all 17 pages as text and parsing produced 9 subject sections with 5 units each.

### 15.2 Discussion

The results demonstrate that the complete Phase-1 and Phase-2 infrastructure works end to end: real data entered through the UI is stored in PostgreSQL and read back by both web and Android clients; syllabus documents are processed and structured with human verification; and the Android application runs independently of the development server, though it still requires the backend to be reachable for data. The system does not yet answer the project's primary research question about recommendation relevance, because semantic indexing and the recommendation engine are not implemented. The parser's output on one document is not an accuracy benchmark; it is a demonstration that the pipeline works and that the review workflow is necessary.

### 15.3 What Is Not Claimed

No improvement in learning outcomes, recommendation accuracy or retrieval quality is claimed. No performance benchmark has been formally measured. No screenshots or results have been fabricated; items not yet available are marked pending.

# CHAPTER 16

## LIMITATIONS AND FUTURE SCOPE

### 16.1 Current Limitations

- No authentication or role-based authorization; endpoints are open on the local network.
- Search is ILIKE-based; no full-text or semantic retrieval yet.
- OCR is not implemented; scanned pages are flagged.
- The recommendation engine, RAG assistant and 3D library visualization are not implemented.
- Offline caching and full back-navigation behaviour in the Android app are pending.
- CSV import only (no Excel), and the import screen lacks a dedicated frontend test.
- The Android app depends on a reachable backend; the API address must be configured.
- Single-library deployment assumptions are untested.
- No formal evaluation with students or faculty has been conducted.

### 16.2 Future Scope

Content indexing with sentence embeddings and FAISS; hybrid retrieval with rank fusion; the explainable recommendation engine with evaluation; the RAG assistant with citation validation; digital-resource discovery; notifications and issue/return integration; the Three.js/R3F 3D library view; authentication and roles; Excel import; offline caching; deployment with HTTPS; and a formal user study.

# CHAPTER 17

## CONCLUSION

Granthवेध was designed to answer not only which books are available, but which books are suitable for a student's syllabus and where they can be found. The implemented system establishes the complete data foundation (18 normalized tables across catalogue, locations, academic structure and syllabus domains), a verified syllabus-intelligence pipeline, a librarian administration interface, a student discovery interface and an Android application sharing one React codebase. Its correctness is supported by 45 backend and 34 frontend automated tests. The project deliberately separates what is implemented from what is planned: the AI-driven retrieval and recommendation components that motivate the project's name remain future work, to be evaluated against the explicit research question before any claim of improvement is made.

# CHAPTER 18

## REFERENCES

The following publicly available documentation was used during development. Formal academic citations will be added before final submission.

1. FastAPI documentation. https://fastapi.tiangolo.com
2. SQLAlchemy 2.0 documentation. https://docs.sqlalchemy.org
3. Alembic documentation. https://alembic.sqlalchemy.org
4. PostgreSQL documentation. https://www.postgresql.org/docs
5. React documentation. https://react.dev
6. Vite documentation. https://vite.dev
7. Tailwind CSS documentation. https://tailwindcss.com/docs
8. Capacitor documentation. https://capacitorjs.com/docs
9. PyMuPDF documentation. https://pymupdf.readthedocs.io
10. Koha Library Management System. https://koha-community.org

# APPENDICES

## Appendix A - API Surface (41 paths)

Books: list/search, create, import (CSV), detail, update, delete, copies list/add.
Copies: detail, update, delete.
Authors: list, create, detail, update, delete.
Subjects: list, create, detail, update, delete.
Libraries and locations: libraries CRUD, floors, sections, racks, shelves (nested create, by-id update/delete).
Academic: universities, programs, branches, semesters.
Syllabus: documents upload/list/detail/file/process/parse/sections/delete; sections list/update/delete/verify/units; units update/delete/topics; topics update/delete.
Health: database round-trip.

## Appendix B - Configuration Sample

Backend environment (values redacted):

```text
DATABASE_URL=postgresql+psycopg://<user>:<password>@localhost:5432/granthvedh_db
TEST_DATABASE_URL=postgresql+psycopg://<user>:<password>@localhost:5432/granthvedh_test_db
CORS_ORIGINS=http://localhost:5173
```

Frontend environment:

```text
VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
```

No credentials are included in this report.

## Appendix C - Source Code

The complete source code is maintained in the project repository (backend, frontend, migrations and tests). Short excerpts are discussed in Chapter 11; entire files are intentionally not reproduced.
