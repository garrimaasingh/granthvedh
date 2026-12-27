# GRANTHवेध: AI-POWERED INTELLIGENT BOOK RECOMMENDATION AND LOCALIZATION SYSTEM

## A Minor Project Report

Submitted in partial fulfilment of the requirements for the award of the degree of

## BACHELOR OF TECHNOLOGY

in

## INFORMATION TECHNOLOGY

Session: July – December 2026

Submitted by

[Student Name 1] – [Enrollment No.]

[Student Name 2] – [Enrollment No.]

[Student Name 3] – [Enrollment No.]

[Student Name 4] – [Enrollment No.]

Under the guidance of

[Project Guide Name], [Designation]

Rajiv Gandhi Proudyogiki Vishwavidyalaya, Bhopal (M.P.)

Indore Institute of Science & Technology, Indore

Pithampur Road, Opposite IIM, Rau, Indore 453331, M.P.

Approved by AICTE, New Delhi; affiliated to RGPV, Bhopal; recognized by UGC under Section 2(f)

# CERTIFICATE

This is to certify that the project entitled "Granthवेध: AI-Powered Intelligent Book Recommendation and Localization System" submitted to Rajiv Gandhi Proudyogiki Vishwavidyalaya, Bhopal (M.P.) in the Department of Information Technology has been carried out by the students named below in partial fulfilment of the requirements for the award of the degree of Bachelor of Technology during the academic session July – December 2026.

The work has been examined and is found to be satisfactory in scope and quality for a minor project submission.

[Student Name 1] – [Enrollment No.]

[Student Name 2] – [Enrollment No.]

[Student Name 3] – [Enrollment No.]

[Student Name 4] – [Enrollment No.]

Project Guide: ______________________

Head of the Department: ______________________

Principal: ______________________

# DECLARATION

We hereby declare that the work presented in this report entitled "Granthवेध: AI-Powered Intelligent Book Recommendation and Localization System" is an authentic record of work carried out by us. The matter embodied in this report has not been submitted by us for the award of any other degree or diploma at this or any other institution.

We further declare that the report is based on the actual implementation in our project repository, and that functionality not yet implemented is explicitly identified as planned or future work rather than claimed as complete.

Place: Indore

Date: ______________

Signatures: [Student Name 1], [Student Name 2], [Student Name 3], [Student Name 4]

# ACKNOWLEDGEMENT

We take this opportunity to express our sincere gratitude to everyone who supported us throughout this minor project.

We thank the Head of the Department for encouragement and for providing the facilities needed to carry out the work. We are grateful to our Project Coordinator for continuous support, timely advice and valuable feedback, and to our Project Guide for expert guidance and constructive suggestions at every stage of design and implementation.

We also thank the library staff whose domain requirements shaped the system, and our classmates and families for their constant encouragement.

# ABSTRACT

University students depend on many textbooks, reference books and digital resources to cover a prescribed syllabus, yet conventional library catalogues primarily answer a narrower question: whether a book is available. They do not indicate whether a book adequately covers the student's syllabus, whether its explanations suit the student's level, where the physical copy is located, or which legitimate alternatives exist when it is issued.

Granthवेध is an academic resource discovery system that treats these questions as one integrated problem. It combines a normalized library catalogue in PostgreSQL, a structured university syllabus hierarchy, explainable recommendation logic, evidence-grounded question answering and physical book localization, exposed through a FastAPI backend and a React frontend that is also packaged as an Android application with Capacitor.

This report documents the system as actually implemented at the time of writing: the catalogue and location modules, the syllabus upload, extraction, parsing, review and verification workflow, the librarian administration interface, the student catalogue and verified-syllabus viewer, the schematic library map, and the Android packaging. Semantic content indexing, the recommendation scoring engine, the retrieval-augmented assistant and the 3D library visualization are presented strictly as planned future work. The implemented system is verified by 45 backend automated tests, 34 frontend tests and 3 live integration tests. No claim is made about improved learning outcomes, since no formal learning study has been conducted.

# TABLE OF CONTENTS

Chapter 1 Introduction

Chapter 2 Problem Statement

Chapter 3 Objectives and Scope

Chapter 4 Literature Review

Chapter 5 Existing and Proposed System

Chapter 6 Feasibility Study

Chapter 7 Requirement Analysis

Chapter 8 Technology Stack

Chapter 9 System Design and Architecture

Chapter 10 Database Design

Chapter 11 System Implementation

Chapter 12 User Interface Design

Chapter 13 Algorithms and Methodology

Chapter 14 Testing and Validation

Chapter 15 Results and Discussion

Chapter 16 Limitations and Future Scope

Chapter 17 Conclusion

Chapter 18 References

Appendices

# LIST OF ABBREVIATIONS

API - Application Programming Interface

APK - Android Application Package

Alembic - Database migration tool for SQLAlchemy

CRUD - Create, Read, Update and Delete

CSV - Comma-Separated Values

DFA - Deterministic Finite Automaton (syllabus terminology only)

DFD - Data Flow Diagram

ER - Entity-Relationship

FAISS - Facebook AI Similarity Search

FK - Foreign Key

FastAPI - Python web framework used for the backend

HTTP / HTTPS - HyperText Transfer Protocol / Secure

JSON / JSONB - JavaScript Object Notation / binary JSON in PostgreSQL

LLM - Large Language Model

OCR - Optical Character Recognition

ORM - Object-Relational Mapper

PDF - Portable Document Format

PK - Primary Key

RAG - Retrieval-Augmented Generation

REST - Representational State Transfer

RGPV - Rajiv Gandhi Proudyogiki Vishwavidyalaya

SQL - Structured Query Language

UI / UX - User Interface / User Experience

UML - Unified Modeling Language

# CHAPTER 1

## INTRODUCTION

### 1.1 Background

Academic libraries hold large collections, but their catalogue systems are largely inventory systems: they record titles, authors, editions and availability. A student, however, arrives with a different instrument - a syllabus - and a different question: which of these books actually helps me learn the prescribed topics? The distance between an available book and a suitable book is bridged today by manual searching, senior students' advice and trial and error.

Granthवेध (from Granth, "book", and Vedh, "insight") is an attempt to close that gap. It is conceived as an intelligent discovery layer that sits on top of an existing library catalogue rather than replacing it. Its four organizing dimensions are academic relevance (does the resource cover my syllabus?), learning suitability (is it appropriate for my level?), physical accessibility (where exactly is it in the library?) and digital accessibility (what legitimate alternatives exist if it is issued?).

### 1.2 Motivation

The project began with an observed, concrete difficulty: a semester syllabus spans multiple subjects, each recommended with several books, and a single library copy may be shared by an entire class. Students therefore need not only metadata search but evidence: which book covers which unit, how deep the coverage is, and where the nearest available copy sits.

### 1.3 Project Identity

Granthवेध is a full-stack application consisting of a PostgreSQL database, a layered FastAPI backend, a React and TypeScript frontend shared between web and Android (via Capacitor), and a document-processing pipeline for syllabus PDFs. The AI capabilities are introduced in phases; the present report distinguishes precisely between what exists and what is planned.

### 1.4 Organization of the Report

Chapters 2 and 3 state the problem, objectives and scope. Chapters 4 and 5 position the work against existing systems. Chapters 6 to 9 cover feasibility, requirements, the technology stack and the architecture. Chapters 10 to 13 document the database, implementation, interface and algorithms. Chapters 14 and 15 report testing and results as measured, and Chapters 16 to 18 record limitations, future scope, conclusions and references.

# CHAPTER 2

## PROBLEM STATEMENT

A university student preparing for one semester typically depends on several textbooks, reference books, laboratory manuals and digital resources. Conventional library catalogues support metadata search - title, author, ISBN, subject, availability - but they do not help the student decide which book to use for a specific syllabus topic.

This produces a set of concrete difficulties. First, students cannot easily identify the most suitable book among many available resources. Second, mapping syllabus topics to actual book contents is almost entirely manual. Third, a book may be relevant to the subject as a whole while inadequately covering a required unit. Fourth, locating a physical copy inside a large library consumes time. Fifth, when the recommended book is issued, students often do not know which alternatives are authorized or available. Sixth, understanding one topic may require searching through several books without any consolidated evidence. Seventh, no conventional system combines academic relevance, learning suitability, content-level retrieval and physical accessibility in a single student-oriented workflow.

The project's primary research question is therefore: can a syllabus-aware recommendation system that combines semantic book-content retrieval, topic-coverage analysis and learner preferences improve academic resource recommendation relevance compared with conventional keyword-based library search? The present report documents the infrastructure and the syllabus intelligence required to investigate that question; it does not claim that the question has already been answered empirically.

# CHAPTER 3

## OBJECTIVES AND SCOPE

### 3.1 Objectives

The project pursues the following objectives, in the order in which they are developed:

1. To model books and their individual physical copies separately, with reliable library location data.
2. To structure university syllabi into universities, programs, branches, semesters, subjects, units and topics, with a human verification step before data becomes authoritative.
3. To index authorized book content and map it to syllabus topics using semantic representations (planned).
4. To recommend resources with an explicit, explainable and testable scoring model rather than an opaque model decision (planned).
5. To answer academic questions from indexed content with citations to book, chapter and page (planned, RAG).
6. To localize recommended resources physically in the library and digitally through authorized alternatives.

### 3.2 Scope: Implemented

The implemented scope covers the catalogue (books, authors, subjects, copies), the physical location hierarchy, the academic structure, syllabus document upload and processing, heuristic parsing into structured sections, the review and verification workflow, the librarian administration interface, the student catalogue and verified-syllabus viewer, the schematic library map, CSV import, runtime server configuration, and the Android application package.

### 3.3 Scope: Planned

Content indexing and embeddings, hybrid retrieval, the recommendation engine, the RAG assistant, digital resource discovery, notifications, issue/return integration, 3D library visualization, authentication and role-based access are outside the implemented scope and are documented as future work.

# CHAPTER 4

## LITERATURE REVIEW

The relevant body of work falls into several recognized categories, each of which solves part of the problem.

Library management systems (for example Koha and commercial ILS products) manage holdings, circulation and MARC-style catalogue records. Digital library platforms add full-text access to repositories of documents. Semantic search research replaces literal keyword matching with vector representations of meaning, typically using sentence embeddings and approximate nearest-neighbour indexes such as FAISS. Retrieval-Augmented Generation (RAG) grounds language-model output in retrieved passages, which reduces unsupported answers and enables citation. Indoor positioning and wayfinding research addresses locating objects inside buildings. Recommendation systems research provides explicit scoring, collaborative filtering and content-based techniques applicable to education.

Each capability exists individually in the literature and in products. The gap addressed by this project is their integration around a specific user - the university student - and a specific artifact - the university syllabus. Granthवेध therefore does not claim novelty for semantic search, RAG or library automation as such; it studies whether combining them with syllabus awareness produces a more useful discovery workflow.

Formal citations to specific papers and product documentation will be added to Chapter 18 before final submission. No citation is presented here that has not been verified.

# CHAPTER 5

## EXISTING AND PROPOSED SYSTEM

### 5.1 Existing System

The existing library system is a conventional catalogue. A librarian records book metadata and copies, and students search by title, author or subject. The system answers "is this book in the library?" It does not know the syllabus, cannot compare a book's content with a unit, does not rank books for a topic, and treats location as a text field rather than a navigable hierarchy. Availability is typically stored as a value that can drift out of date.

### 5.2 Limitations of the Existing System

- No connection between catalogue records and the university syllabus.
- No content-level analysis of books.
- No explanation of why a book is recommended.
- Weak location support inside the building.
- No consolidated view of alternatives when a copy is issued.

### 5.3 Proposed System

Granthवेध adds an intelligent layer while keeping the library as the system of record for holdings. It structures the syllabus, links parsed subject sections to catalogue subjects, lets librarians verify the structure, and exposes the result to students. Availability is derived from copy statuses rather than stored separately, and each copy resolves to a full location path (library, floor, section, rack, shelf) that can drive both text instructions and a visual map.

### 5.4 Differentiation

The differentiator is not any single technology but the workflow: a student selects their academic context, searches or asks a question, discovers suitable and available books with explanations, explores evidence with source references, and locates the physical or digital resource - within one interface.

# CHAPTER 6

## FEASIBILITY STUDY

### 6.1 Technical Feasibility

The system is built entirely on mature open-source components: PostgreSQL for relational data, FastAPI and SQLAlchemy for the backend, React and TypeScript for the frontend, PyMuPDF for PDF processing, and Capacitor for Android packaging. All have been installed and exercised on the development machine (Windows, Python 3.14, Node 24, PostgreSQL 19, Android SDK with Java 21). The Android APK has been compiled and installed on a physical device, demonstrating technical feasibility rather than assuming it.

### 6.2 Economic Feasibility

All components are free or already licensed by the institution. No paid AI inference is required for the implemented phases; planned local inference uses Ollama, which runs without API fees subject to hardware limits. Development hardware is standard student hardware.

### 6.3 Operational Feasibility

The librarian workflow mirrors existing practice - records are entered through forms and reviewed before verification - so it requires no programming knowledge. Students use a familiar search interface. The system complements, rather than replaces, the existing library management system.

### 6.4 Schedule Feasibility

The project follows a phase-wise plan with testing after each phase, allowing partial functionality to remain demonstrable at any point (catalogue, admin, syllabus, mobile) rather than depending on a final integration.

### 6.5 Legal and Ethical Feasibility

Only content the institution is legally permitted to use will be indexed. The system does not distribute unauthorised copyrighted PDFs and links only to authorized digital resources. Uploaded syllabus documents are institutional academic documents handled within the project's storage.

# CHAPTER 7

## REQUIREMENT ANALYSIS

### 7.1 Actors

- **Student:** searches the catalogue, views books, availability and locations, browses verified syllabi, and (in later phases) asks questions.
- **Librarian:** manages books, copies, authors, subjects, locations, academic structure, and syllabus documents; reviews and verifies parsed structures.
- **Administrator:** will manage roles and system configuration (authentication is a later phase).

### 7.2 Functional Requirements (Implemented)

1. The system shall maintain book metadata, including multiple ordered authors and a subject.
2. The system shall maintain individual physical copies with unique accession numbers and statuses.
3. The system shall maintain a Library → Floor → Section → Rack → Shelf hierarchy.
4. The system shall prevent a copy from being marked available unless it has a shelf assignment.
5. The system shall derive availability from copy statuses.
6. The system shall support book search by title, author, ISBN, subject, publisher and description text.
7. The system shall display a book's copies with their full location path.
8. The system shall allow librarians to upload syllabus PDFs with validation and duplicate detection.
9. The system shall extract page-level text from syllabus PDFs and flag scanned pages that require OCR.
10. The system shall parse extracted text into subject sections, units and topics.
11. The system shall allow a librarian to assign a section to a subject, edit units and topics, and verify the section.
12. The system shall prevent editing of verified sections.
13. The system shall maintain universities, programs, branches and semesters.
14. The system shall import books from CSV with per-row error reporting.
15. The system shall let the user change the API server address at runtime.

### 7.3 Functional Requirements (Planned)

Semantic retrieval, recommendation ranking, RAG answers with validated citations, digital-resource discovery, notifications, issue/return integration and 3D localization are planned and not implemented.

### 7.4 Non-Functional Requirements

- **Correctness and integrity:** database constraints enforce invariants (unique accession numbers, available-requires-shelf, referential actions).
- **Modularity:** layered backend with clear responsibilities and reusable frontend components.
- **Usability:** responsive interface with loading, empty and error states; clear academic visual language.
- **Security:** passwords and secrets only in local environment files, never committed; no credentials exposed in logs or documentation. Authentication is not yet implemented and the current endpoints are open on the local network.
- **Performance:** paginated lists and indexed foreign keys; extraction runs as a background task.
- **Portability:** the same frontend codebase serves web and Android.
- **Testability:** automated backend and frontend suites run without manual steps.

# CHAPTER 8

## TECHNOLOGY STACK

The stack was chosen to keep one language for the backend and AI work (Python), one for the frontend (TypeScript), and a single relational source of truth (PostgreSQL).

Backend: Python 3.14, FastAPI 0.168, Pydantic 2.14, SQLAlchemy 2.1, Alembic 1.20, psycopg 3.3, Uvicorn. FastAPI provides typed routing, automatic OpenAPI documentation and dependency injection; SQLAlchemy provides the ORM and migrations via Alembic.

Database: PostgreSQL 19, chosen for relational integrity, indexing, JSONB support (used for book keywords) and full-text search capability reserved for the retrieval phase.

Document processing: PyMuPDF 1.28 for PDF text extraction; python-multipart for uploads.

Frontend: React 19.3, TypeScript 7, Vite 8.4, Tailwind CSS 4.3, React Router 7.

Mobile: Capacitor 8 wrapping the same frontend in a native Android WebView container; Gradle 9.8 / Java 21 / Android SDK for the APK.

Testing: Pytest 8 and HTTPX on the backend; Vitest 5, React Testing Library and jsdom on the frontend.

Planned AI layer: Sentence Transformers for embeddings, FAISS for vector similarity, Ollama for local LLM inference. These are not part of the implemented system.

# CHAPTER 9

## SYSTEM DESIGN AND ARCHITECTURE

### 9.1 Architectural Style

Granthवेध uses a modular client-server architecture. The React client communicates over HTTP with the FastAPI backend, which is the only component that accesses PostgreSQL. This separation allows the same backend to serve web and Android clients, and keeps database authority in one place.

### 9.2 Backend Layering

The backend is layered as API routers → services → repositories → ORM models, with Pydantic schemas as the boundary contract. Routers handle HTTP concerns; services own business rules and transactions; repositories build queries; models define the schema mapping. This prevents a monolithic backend file and makes each layer independently testable.

### 9.3 Major Modules

- **Catalogue module:** books, authors, subjects, copies, search and availability.
- **Localization module:** library hierarchy and location resolution.
- **Academic module:** universities, programs, branches, semesters.
- **Syllabus module:** document upload, extraction worker, parser, sections/units/topics, review and verification.
- **Administration module:** the librarian interface consuming the same APIs.
- **Student module:** catalogue, book detail, verified syllabus viewer and library map.

### 9.4 Design Principles

PostgreSQL is the source of truth and any future vector index is only a retrieval aid. Recommendation logic will remain separate from the language model. Hybrid retrieval will combine lexical and semantic search. Page-level source metadata is preserved for future citations. OCR is conditional. The core is built before advanced visualization. Integrity is enforced by the database, not only by application code.

### 9.5 Architecture Diagrams

The overall architecture diagram, DFD levels 0 and 1, use-case diagram, sequence diagram for book search and activity diagram for book entry are provided as separate Mermaid sources in docs/minor_project_report/diagrams. They are derived from this implemented structure; the AI recommendation workflow diagram is explicitly labelled as planned.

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
