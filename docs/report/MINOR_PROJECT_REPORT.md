# Granthवेध - Minor Project Report (working draft)

**AI-Powered Intelligent Book Recommendation and Localization System**

Status: living draft. Phase 1 is implemented; later phases are described as
planned work and are clearly marked. No result in this report is claimed
without having been measured.

---

## Abstract

University students must choose among many textbooks and reference books to
cover a prescribed syllabus, but conventional library catalogues only answer
"is this book available?", not "is this book suitable for what I need to
learn?". Granthवेध is an academic resource discovery system that combines
structured catalogue data, syllabus intelligence, semantic book-content
retrieval and physical library localization. This report describes the design
and the current Phase 1 implementation: the catalogue, physical-copy inventory
and location hierarchy backed by PostgreSQL, served through a FastAPI REST
API. AI-assisted recommendation and evidence-grounded question answering are
planned for subsequent phases.

## 1. Introduction

Library systems manage holdings; students need discovery. The gap between a
syllabus topic and the chapters that actually explain it is usually bridged by
manual searching across several books. Granthवेध addresses that gap as a layer
on top of an existing library catalogue, integrating academic relevance,
learning suitability, physical accessibility and legitimate digital
alternatives in one workflow.

## 2. Problem statement

1. Students cannot easily tell which of many books best covers their syllabus.
2. Mapping syllabus topics to book contents is manual.
3. Books may be relevant to a subject but insufficient for a required topic.
4. Locating a physical book inside a large library is time-consuming.
5. When a book is unavailable, students often do not know legitimate
   alternatives.
6. Library search does not combine relevance, suitability, content retrieval
   and accessibility.

## 3. Objectives

1. Represent books and their individual physical copies as separate entities
   with reliable location data.
2. Structure university syllabi into units and topics (Phase 2).
3. Index authorized book content and map it to syllabus topics (Phase 3).
4. Recommend resources with an explicit, explainable scoring model (Phase 4).
5. Answer academic questions with evidence-grounded RAG and verified citations
   (Phase 5).
6. Localize books in the physical library, with a 3D view as a later step
   (Phase 6).

## 4. Scope

In scope for the current phase: catalogue CRUD, author/subject management,
physical copies, and the Library -> Floor -> Section -> Rack -> Shelf
hierarchy with REST APIs and automated tests.

Out of scope for now: authentication, issue/return integration, syllabus
processing, embeddings, LLM answering and the 3D visualization.

## 5. Related work (to be completed)

Existing library discovery systems, semantic search, and RAG-based academic
assistants each provide parts of the functionality. The project's contribution
is their integration around syllabus-aware, student-oriented discovery.
References must be added with proper citations before submission.

## 6. Methodology

- Incremental, test-driven development in phases.
- PostgreSQL as the source of truth; FAISS (later) only as a retrieval index.
- Explicit recommendation scoring kept separate from the LLM.
- Hybrid retrieval (lexical + semantic) planned for the search phase.
- Evaluation with precision/recall-style measures on prepared query sets and
  with feedback from students and librarians.

## 7. System design

- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS (implemented).
- **Backend:** FastAPI, Pydantic v2, SQLAlchemy 2, Alembic.
- **Database:** PostgreSQL 19.
- **AI layer (later):** Sentence Transformers, FAISS, Ollama.

Layering: API -> services -> repositories -> ORM models. See
`docs/architecture/backend.md`.

## 8. Database design

Ten tables: `subjects`, `authors`, `books`, `book_authors`, `libraries`,
`floors`, `sections`, `racks`, `shelves`, `book_copies`. Key design decisions:

- Book metadata and physical copies are separate entities.
- Availability is derived from copy statuses, never stored.
- A copy can be registered before shelving, but the database enforces
  `status = 'available' => shelf_id IS NOT NULL`.
- Deletion safeguards use foreign-key RESTRICT for books and shelves.

Full details in `docs/database/schema.md`.

## 9. Implementation status

**Phase 1 (completed):** REST API with 19 paths / 46 operations; initial
Alembic migration applied to PostgreSQL; 26 backend automated tests passing.
Student-facing React catalogue (search by title/author/ISBN, subject and
availability filters, book detail with copy status and physical location);
13 frontend tests plus a production build passing; live frontend-to-backend
integration verified.

**Admin interface (in progress):** librarian workspace with author, subject,
book, physical-copy, library-location and academic-structure management wired
to the API. All writes go through FastAPI into PostgreSQL - no direct database
access from the UI. CSV/Excel bulk import is designed for but not implemented
yet.

**Later phases:** syllabus extraction, content indexing, recommendation
engine, RAG assistant, 3D localization, librarian/admin interfaces and
authentication.

**Phase 2 (started):** academic structure (university -> program -> branch ->
semester) implemented in the backend and admin UI; syllabus PDF upload,
storage, PyMuPDF extraction and the syllabus document manager implemented;
heuristic parsing into subject sections, units and topics implemented and
validated on a real RGPV syllabus (9 sections x 5 units); review and
verification workflow implemented in the backend (subject assignment, unit and
topic editing, read-only verified sections) and in the librarian review screen.
The student syllabus viewer follows.

## 10. Testing and evaluation

Current: 26 backend tests covering CRUD, validation, conflict handling,
availability aggregation and location resolution, executed against a
dedicated PostgreSQL test database (migration validated by the suite itself).
13 frontend tests cover API error normalization, catalogue states
(loading/success/empty/error+retry), book detail rendering with locations and
search behaviour; an opt-in integration suite exercises the frontend service
layer against the live backend.

Planned evaluation:

| Component | Measure |
|---|---|
| Search | accuracy, latency vs. keyword baseline |
| Syllabus extraction | unit/topic extraction accuracy |
| Topic mapping | precision / recall |
| Recommendations | relevance judged by students/faculty |
| RAG answers | correctness, citation correctness |

No claim about improved learning outcomes will be made without an
appropriate study.

## 11. Limitations

- No authentication yet; endpoints are open in the current phase.
- ILIKE search only; no semantic retrieval yet.
- No frontend yet.
- Single-library deployment assumptions are untested.

## 12. Future work

Syllabus intelligence, content indexing, explainable recommendations, RAG with
citation validation, digital-resource discovery, notifications, 3D library
navigation and a full frontend.

## References

To be added.
