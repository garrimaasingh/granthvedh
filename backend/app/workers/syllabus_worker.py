import uuid

from app.db.session import SessionLocal
from app.repositories.syllabus_repository import SyllabusDocumentRepository
from app.services.syllabus_extraction import extract_document


def run_extraction_job(document_id: uuid.UUID) -> None:
    """Background entry point: opens its own session after the request ended."""
    with SessionLocal() as db:
        document = SyllabusDocumentRepository(db).get(document_id)
        if document is None:
            return
        extract_document(db, document)
