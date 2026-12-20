# Database Schema - Phase 1

Status: **implemented** (migration `d6270766b36d`, PostgreSQL 19).
PostgreSQL is the single source of truth for all structured data.

## ER diagram

```mermaid
erDiagram
    SUBJECTS ||--o{ BOOKS : categorizes
    BOOKS ||--o{ BOOK_AUTHORS : has
    AUTHORS ||--o{ BOOK_AUTHORS : writes
    BOOKS ||--o{ BOOK_COPIES : has
    LIBRARIES ||--o{ FLOORS : contains
    FLOORS ||--o{ SECTIONS : contains
    SECTIONS ||--o{ RACKS : contains
    RACKS ||--o{ SHELVES : contains
    SHELVES ||--o{ BOOK_COPIES : stores
```

```text
 subjects 1 ──< books >──< book_authors >── 1 authors
                  │
                  └──< book_copies >── 1 shelves
                                          │
                                        racks
                                          │
                                       sections
                                          │
                                        floors
                                          │
                                       libraries
```

## Tables

All primary keys are UUIDs. Mutable tables carry `created_at` / `updated_at`
(`timestamptz`, `CURRENT_TIMESTAMP` server default).

### Catalogue

| Table | Columns | Constraints |
|---|---|---|
| `subjects` | id, name, code, description | `name` UNIQUE, `code` UNIQUE |
| `authors` | id, name, bio | `name` UNIQUE |
| `books` | id, isbn, title, subtitle, publisher, edition, publication_year, description, language, cover_image_url, keywords, subject_id | `isbn` UNIQUE; `subject_id` FK -> subjects `ON DELETE SET NULL`; CHECK publication_year 1000-2100; index on `title`, `subject_id` |
| `book_authors` | book_id, author_id, author_order | PK (book_id, author_id); book FK CASCADE; author FK RESTRICT; index on author_id |

`books.keywords` is `JSON` with a `JSONB` variant on PostgreSQL (ready for GIN
indexing in the search phase).

### Library location hierarchy

| Table | Columns | Constraints |
|---|---|---|
| `libraries` | id, name, code, address | `code` UNIQUE |
| `floors` | id, library_id, name, level | FK CASCADE; UNIQUE (library_id, level) |
| `sections` | id, floor_id, name, code | FK CASCADE; UNIQUE (floor_id, name) |
| `racks` | id, section_id, code, description | FK CASCADE; UNIQUE (section_id, code) |
| `shelves` | id, rack_id, code, capacity | FK CASCADE; UNIQUE (rack_id, code); CHECK capacity > 0 |

Each composite UNIQUE constraint is backed by an index whose leading column is
the foreign key, so it also serves FK lookups; no redundant single-column
indexes are created.

### Physical copies

| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| book_id | uuid | FK -> books, RESTRICT, indexed |
| shelf_id | uuid | FK -> shelves, RESTRICT, indexed, **nullable** |
| accession_number | varchar(50) | UNIQUE, NOT NULL |
| status | varchar(20) | `available`, `issued`, `reserved`, `processing`, `damaged`, `lost`, `withdrawn`; indexed |
| condition | varchar(50) | nullable |
| notes | text | nullable |

CHECK constraint:

```sql
status <> 'available' OR shelf_id IS NOT NULL
```

A copy may be registered before it is shelved (`processing`), but it can never
be marked `available` without a physical shelf.

## Integrity and deletion policy

- Location levels cascade: deleting a library removes its floors, sections,
  racks and shelves.
- `book_copies` protects books and shelves with `ON DELETE RESTRICT`: a book
  with copies, or a shelf holding copies, cannot be deleted (API returns 409).
- Deleting a subject only detaches it from books (`SET NULL`); books survive.
- ORM relationships use `passive_deletes="all"` where the database must decide,
  so SQLAlchemy never silently nulls or deletes protected rows.

## Derived values

Availability is computed from copies, never stored:

- `total_copies` = number of copies of the book.
- `available_copies` = copies whose status is `available`.

This keeps availability correct by construction and allows a book to be
displayed as academically relevant even when every copy is currently issued.

## Future entities (later phases)

Users, syllabus documents/units/topics, book chunks, topic-book mappings,
digital resources, recommendations, book issues and notifications. They are
intentionally not part of Phase 1.

## Phase 2 additions (academic structure, migration `fa22f3a2f75c`)

| Table | Columns | Constraints |
|---|---|---|
| `universities` | id, name, code | code UNIQUE |
| `programs` | id, university_id, name, code | FK CASCADE; UNIQUE (university_id, code) |
| `branches` | id, program_id, name, code | FK CASCADE; UNIQUE (program_id, code) |
| `semesters` | id, branch_id, number, name | FK CASCADE; UNIQUE (branch_id, number); CHECK number 1-12 |

Syllabus documents (next increment) will reference `subjects` and `semesters`
with RESTRICT, so the academic structure cannot be deleted while a syllabus
depends on it.

## Phase 2 additions (syllabus documents, migration `17aa96a2877e`)

| Table | Columns | Constraints |
|---|---|---|
| `syllabus_documents` | id, semester_id, title, original_filename, storage_path, checksum, file_size, page_count, status, extraction_method, error_message, processed_at | FK semester RESTRICT, indexed; checksum UNIQUE |

Status values: `uploaded`, `processing`, `ready_for_review`, `verified`,
`failed`. The record is file-level on purpose: one PDF can cover several
subjects, so units/topics will reference subject sections of the document in a
later migration. The PDF itself lives on disk; the database stores its relative
path and checksum.

## Phase 2 additions (structured syllabus, migration `0abb9fbb0107`)

| Table | Columns | Constraints |
|---|---|---|
| `syllabus_sections` | id, document_id, subject_id, title, status, verified_at | FK document CASCADE; FK subject RESTRICT (nullable until reviewed); UNIQUE (document_id, subject_id) |
| `syllabus_units` | id, section_id, number, title, description, position | FK section CASCADE; UNIQUE (section_id, number) |
| `syllabus_topics` | id, unit_id, parent_topic_id, name, description, position | FK unit CASCADE; parent FK self CASCADE |

Section status: `draft` or `verified`. Parsed sections start as drafts and
only become authoritative after librarian review; a verified structure cannot
be re-parsed (a new document revision is required).
