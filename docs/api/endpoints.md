# API - Phase 1

Base URL: `http://127.0.0.1:8000/api/v1`
Interactive documentation: `/docs` (Swagger UI) and `/openapi.json`.

## Conventions

- JSON everywhere; UUIDs are serialized as strings.
- Book lists are paginated: `{ "items": [...], "total": 0, "page": 1, "page_size": 20 }`,
  `page >= 1`, `1 <= page_size <= 100`.
- Domain errors use `{ "error": { "code": "...", "message": "..." } }`.
- Request-validation errors use FastAPI's standard `422 {"detail": [...]}`.

## Endpoints

### Health

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Liveness and real database round-trip (503 if the DB is unreachable) |

### Books

| Method | Path | Description |
|---|---|---|
| GET | `/books` | Search + filter + paginate |
| POST | `/books` | Create a book with authors |
| GET | `/books/{book_id}` | Book detail with copies and locations |
| PATCH | `/books/{book_id}` | Partial update |
| DELETE | `/books/{book_id}` | Delete (409 if copies exist) |
| GET | `/books/{book_id}/copies` | List physical copies |
| POST | `/books/{book_id}/copies` | Register a physical copy |

`GET /books` query parameters: `q`, `subject_id`, `author_id`,
`available_only`, `page`, `page_size`, `sort`
(`title`, `-title`, `publication_year`, `-publication_year`, `created_at`,
`-created_at`).

`q` searches title, subtitle, author name, ISBN, publisher, subject name and
description (case-insensitive ILIKE in Phase 1).

### Copies

| Method | Path | Description |
|---|---|---|
| GET | `/copies/{copy_id}` | Copy with full location path |
| PATCH | `/copies/{copy_id}` | Update shelf, status, condition, notes |
| DELETE | `/copies/{copy_id}` | Remove a copy |

### Authors

| Method | Path |
|---|---|
| GET / POST | `/authors` |
| GET / PATCH / DELETE | `/authors/{author_id}` |

### Subjects

| Method | Path |
|---|---|
| GET / POST | `/subjects` |
| GET / PATCH / DELETE | `/subjects/{subject_id}` |

### Libraries

| Method | Path | Description |
|---|---|---|
| GET / POST | `/libraries` | List / create |
| GET / PATCH / DELETE | `/libraries/{library_id}` | Delete cascades children but is blocked (409) while copies exist |
| GET / POST | `/libraries/{library_id}/floors` | List / create floors |

### Locations

| Method | Path |
|---|---|
| GET / PATCH / DELETE | `/floors/{floor_id}` |
| GET / POST | `/floors/{floor_id}/sections` |
| GET / PATCH / DELETE | `/sections/{section_id}` |
| GET / POST | `/sections/{section_id}/racks` |
| GET / PATCH / DELETE | `/racks/{rack_id}` |
| GET / POST | `/racks/{rack_id}/shelves` |
| GET / PATCH / DELETE | `/shelves/{shelf_id}` |

### Academic structure

| Method | Path |
|---|---|
| GET / POST | `/universities` |
| GET / PATCH / DELETE | `/universities/{university_id}` |
| GET / POST | `/universities/{university_id}/programs` |
| GET / PATCH / DELETE | `/programs/{program_id}` |
| GET / POST | `/programs/{program_id}/branches` |
| GET / PATCH / DELETE | `/branches/{branch_id}` |
| GET / POST | `/branches/{branch_id}/semesters` |
| GET / PATCH / DELETE | `/semesters/{semester_id}` |

### Syllabus documents

| Method | Path | Description |
|---|---|---|
| POST | `/syllabus-documents` | Multipart upload (`file`, `semester_id`, `title`) |
| GET | `/syllabus-documents` | Filter by `semester_id` and `status` |
| GET | `/syllabus-documents/{document_id}` | Metadata and processing status |
| GET | `/syllabus-documents/{document_id}/file` | Download the stored PDF |
| POST | `/syllabus-documents/{document_id}/process` | Queue extraction (202) |
| POST | `/syllabus-documents/{document_id}/parse` | Parse extracted text into sections, units and topics |
| GET | `/syllabus-documents/{document_id}/sections` | Structured sections with nested units and topics |
| DELETE | `/syllabus-documents/{document_id}` | Remove record, PDF and artifact |

### Syllabus structure review

| Method | Path | Description |
|---|---|---|
| PATCH | `/syllabus-sections/{section_id}` | Assign a subject / rename a draft section |
| DELETE | `/syllabus-sections/{section_id}` | Delete a draft section |
| POST | `/syllabus-sections/{section_id}/verify` | Verify (requires subject + unit) |
| POST | `/syllabus-sections/{section_id}/units` | Add a unit |
| PATCH / DELETE | `/syllabus-units/{unit_id}` | Update / delete a unit |
| POST | `/syllabus-units/{unit_id}/topics` | Add a topic |
| PATCH / DELETE | `/syllabus-topics/{topic_id}` | Update / delete a topic |

Verified sections are read-only; changing them requires a new document
revision.

## Examples

Create a book:

```bash
curl -X POST http://127.0.0.1:8000/api/v1/books \
  -H "Content-Type: application/json" \
  -d '{"title": "Database System Concepts", "isbn": "978-0073523323", "author_ids": []}'
```

Register a shelved copy:

```json
POST /api/v1/books/{book_id}/copies
{
  "accession_number": "ACC-1001",
  "shelf_id": "0f0e...",
  "status": "available"
}
```

Copy detail includes the resolved location:

```json
{
  "id": "...",
  "book_id": "...",
  "accession_number": "ACC-1001",
  "status": "available",
  "shelf_id": "...",
  "location": {
    "library": "Central Library", "floor": "First Floor",
    "section": "Computer Science", "rack": "B4", "shelf": "3",
    "library_id": "...", "floor_id": "...", "section_id": "...",
    "rack_id": "...", "shelf_id": "..."
  }
}
```
