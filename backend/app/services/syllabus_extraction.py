from __future__ import annotations

import json
import logging
from datetime import datetime, timezone

import pymupdf
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.syllabus import SyllabusDocument, SyllabusDocumentStatus

logger = logging.getLogger(__name__)

# Pages with less extractable text than this (and images) are treated as
# scanned and need OCR. OCR is not available yet, so they are flagged.
MIN_TEXT_CHARS_PER_PAGE = 40


def extract_document(db: Session, document: SyllabusDocument) -> None:
    """Extract page text with PyMuPDF and store the raw artifact.

    Page-level metadata is preserved so later parsing and citations can point
    back to exact pages. The database only stores the structured result and
    the document status; the raw text lives in data/processed/syllabus.
    """
    settings = get_settings()
    pdf_path = settings.syllabus_storage_dir / document.storage_path

    document.status = SyllabusDocumentStatus.PROCESSING
    document.error_message = None
    db.commit()

    try:
        pages: list[dict[str, object]] = []
        methods: set[str] = set()

        with pymupdf.open(pdf_path) as pdf:
            page_count = pdf.page_count
            for number, page in enumerate(pdf, start=1):
                text = page.get_text("text")
                needs_ocr = len(text.strip()) < MIN_TEXT_CHARS_PER_PAGE and bool(
                    page.get_images()
                )
                method = "ocr_required" if needs_ocr else "text"
                methods.add(method)
                pages.append({"page": number, "method": method, "text": text})

        artifact_path = settings.processed_data_dir / "syllabus" / f"{document.id}.json"
        artifact_path.parent.mkdir(parents=True, exist_ok=True)
        artifact_path.write_text(
            json.dumps(
                {"document_id": str(document.id), "pages": pages},
                ensure_ascii=False,
                indent=2,
            ),
            encoding="utf-8",
        )

        document.page_count = page_count
        if "ocr_required" in methods and "text" not in methods:
            document.extraction_method = "ocr_required"
            document.status = SyllabusDocumentStatus.FAILED
            document.error_message = (
                "All pages appear to be scanned images. OCR is required but not available yet."
            )
        else:
            document.extraction_method = "mixed" if "ocr_required" in methods else "text"
            document.status = SyllabusDocumentStatus.READY_FOR_REVIEW
            if "ocr_required" in methods:
                document.error_message = (
                    "Some pages appear to be scanned images and were skipped (OCR not available yet)."
                )
        document.processed_at = datetime.now(timezone.utc)
        db.commit()
    except Exception as exc:
        db.rollback()
        logger.exception("Syllabus extraction failed for document %s", document.id)
        document.status = SyllabusDocumentStatus.FAILED
        document.error_message = f"Extraction failed: {exc.__class__.__name__}"
        db.commit()
