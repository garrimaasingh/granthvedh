from __future__ import annotations

import csv
import io

from sqlalchemy.orm import Session

from app.core.exceptions import DomainError, UnprocessableError
from app.repositories.author_repository import AuthorRepository
from app.repositories.subject_repository import SubjectRepository
from app.schemas.book import BookCreate
from app.services.book_service import BookService

MAX_ROWS = 500


def _parse_year(value: str) -> int | None:
    if not value.strip():
        return None
    return int(value)


def import_books_csv(db: Session, content: bytes) -> dict:
    """Import books from a CSV file.

    Recognised columns (case-insensitive): title (required), subtitle, isbn,
    publisher, edition, publication_year, language, description, keywords
    (semicolon separated), subject (existing subject name) and authors
    (semicolon separated, existing author names).

    Each row is imported independently: valid rows are kept even when other
    rows fail, and every failure is reported with its spreadsheet row number.
    """
    try:
        text = content.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise UnprocessableError(
            "The CSV must be UTF-8 encoded", code="BOOK_IMPORT_INVALID_ENCODING"
        ) from exc

    reader = csv.DictReader(io.StringIO(text))
    if reader.fieldnames is None or "title" not in [
        field.strip().lower() for field in reader.fieldnames
    ]:
        raise UnprocessableError(
            "The CSV must contain a 'title' column",
            code="BOOK_IMPORT_INVALID_HEADER",
        )

    rows = list(reader)
    if len(rows) > MAX_ROWS:
        raise UnprocessableError(
            f"The CSV contains more than {MAX_ROWS} rows; split it into smaller files",
            code="BOOK_IMPORT_TOO_MANY_ROWS",
        )

    authors = AuthorRepository(db)
    subjects = SubjectRepository(db)
    service = BookService(db)

    created = 0
    failed: list[dict] = []

    for line_number, row in enumerate(rows, start=2):  # line 1 is the header
        normalized = {
            (key or "").strip().lower(): (value or "").strip() for key, value in row.items()
        }
        title = normalized.get("title", "")
        if not title:
            failed.append({"row": line_number, "message": "Title is required."})
            continue

        try:
            subject_id = None
            subject_name = normalized.get("subject", "")
            if subject_name:
                subject = subjects.get_by_name(subject_name)
                if subject is None:
                    raise ValueError(f"Unknown subject '{subject_name}'.")
                subject_id = subject.id

            author_ids = []
            for name in [
                item.strip()
                for item in normalized.get("authors", "").split(";")
                if item.strip()
            ]:
                author = authors.get_by_name(name)
                if author is None:
                    raise ValueError(f"Unknown author '{name}'.")
                author_ids.append(author.id)

            payload = BookCreate(
                title=title,
                subtitle=normalized.get("subtitle") or None,
                isbn=normalized.get("isbn") or None,
                publisher=normalized.get("publisher") or None,
                edition=normalized.get("edition") or None,
                publication_year=_parse_year(normalized.get("publication_year", "")),
                description=normalized.get("description") or None,
                language=normalized.get("language") or "English",
                keywords=[
                    item.strip()
                    for item in normalized.get("keywords", "").split(";")
                    if item.strip()
                ],
                subject_id=subject_id,
                author_ids=author_ids,
            )
            service.create_book(payload)
            created += 1
        except DomainError as exc:
            db.rollback()
            failed.append({"row": line_number, "message": exc.message})
        except ValueError as exc:
            db.rollback()
            failed.append({"row": line_number, "message": str(exc)})

    return {"created": created, "total_rows": len(rows), "failed": failed}
