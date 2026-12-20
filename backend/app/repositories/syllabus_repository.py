from __future__ import annotations

import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.syllabus import (
    SyllabusDocument,
    SyllabusDocumentStatus,
    SyllabusSection,
    SyllabusUnit,
)


class SyllabusDocumentRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, document_id: uuid.UUID) -> SyllabusDocument | None:
        return self.db.get(SyllabusDocument, document_id)

    def get_by_checksum(self, checksum: str) -> SyllabusDocument | None:
        return self.db.scalars(
            select(SyllabusDocument).where(SyllabusDocument.checksum == checksum)
        ).first()

    def list(
        self,
        *,
        semester_id: uuid.UUID | None = None,
        status: SyllabusDocumentStatus | None = None,
    ) -> list[SyllabusDocument]:
        stmt = select(SyllabusDocument)
        if semester_id is not None:
            stmt = stmt.where(SyllabusDocument.semester_id == semester_id)
        if status is not None:
            stmt = stmt.where(SyllabusDocument.status == status)
        stmt = stmt.order_by(SyllabusDocument.created_at.desc())
        return list(self.db.scalars(stmt).all())

    def add(self, document: SyllabusDocument) -> SyllabusDocument:
        self.db.add(document)
        return document

    def delete(self, document: SyllabusDocument) -> None:
        self.db.delete(document)


class SyllabusSectionRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    @staticmethod
    def _options():
        return selectinload(SyllabusSection.units).selectinload(SyllabusUnit.topics)

    def get(self, section_id: uuid.UUID) -> SyllabusSection | None:
        stmt = (
            select(SyllabusSection)
            .where(SyllabusSection.id == section_id)
            .options(self._options())
            .execution_options(populate_existing=True)
        )
        return self.db.scalars(stmt).first()

    def list_by_document(self, document_id: uuid.UUID) -> list[SyllabusSection]:
        stmt = (
            select(SyllabusSection)
            .where(SyllabusSection.document_id == document_id)
            .options(self._options())
            .order_by(SyllabusSection.title)
            .execution_options(populate_existing=True)
        )
        return list(self.db.scalars(stmt).all())

    def list(
        self,
        *,
        subject_id: uuid.UUID | None = None,
        semester_id: uuid.UUID | None = None,
        status=None,
    ) -> list[SyllabusSection]:
        stmt = select(SyllabusSection).join(SyllabusDocument)
        if subject_id is not None:
            stmt = stmt.where(SyllabusSection.subject_id == subject_id)
        if semester_id is not None:
            stmt = stmt.where(SyllabusDocument.semester_id == semester_id)
        if status is not None:
            stmt = stmt.where(SyllabusSection.status == status)
        stmt = stmt.options(self._options()).order_by(SyllabusSection.title)
        return list(self.db.scalars(stmt).all())

    def add(self, section: SyllabusSection) -> SyllabusSection:
        self.db.add(section)
        return section
