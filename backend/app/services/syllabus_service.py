from __future__ import annotations

import hashlib
import json
import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import UploadFile
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.exceptions import ConflictError, NotFoundError, UnprocessableError
from app.db.transactions import commit_or_conflict
from app.models.academic import Semester
from app.models.syllabus import (
    SyllabusDocument,
    SyllabusDocumentStatus,
    SyllabusSection,
    SyllabusSectionStatus,
    SyllabusTopic,
    SyllabusUnit,
)
from app.repositories.academic_repository import AcademicRepository
from app.repositories.subject_repository import SubjectRepository
from app.repositories.syllabus_repository import (
    SyllabusDocumentRepository,
    SyllabusSectionRepository,
)
from app.schemas.syllabus import (
    SyllabusSectionUpdate,
    SyllabusTopicCreate,
    SyllabusTopicUpdate,
    SyllabusUnitCreate,
    SyllabusUnitUpdate,
)
from app.services.syllabus_parser import parse_pages


class SyllabusService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.documents = SyllabusDocumentRepository(db)
        self.sections = SyllabusSectionRepository(db)
        self.academic = AcademicRepository(db)
        self.subjects = SubjectRepository(db)
        self.settings = get_settings()

    def list_documents(
        self,
        *,
        semester_id: uuid.UUID | None = None,
        status: SyllabusDocumentStatus | None = None,
    ) -> list[SyllabusDocument]:
        return self.documents.list(semester_id=semester_id, status=status)

    def get_document(self, document_id: uuid.UUID) -> SyllabusDocument:
        document = self.documents.get(document_id)
        if document is None:
            raise NotFoundError(
                f"Syllabus document '{document_id}' was not found",
                code="SYLLABUS_DOCUMENT_NOT_FOUND",
            )
        return document

    def file_path(self, document: SyllabusDocument) -> Path:
        return self.settings.syllabus_storage_dir / document.storage_path

    def artifact_path(self, document: SyllabusDocument) -> Path:
        return self.settings.processed_data_dir / "syllabus" / f"{document.id}.json"

    async def create_document(
        self, *, file: UploadFile, semester_id: uuid.UUID, title: str
    ) -> SyllabusDocument:
        if self.academic.get(Semester, semester_id) is None:
            raise NotFoundError(
                f"Semester '{semester_id}' was not found", code="SEMESTER_NOT_FOUND"
            )

        max_bytes = self.settings.max_syllabus_upload_mb * 1024 * 1024
        content = await file.read(max_bytes + 1)
        if not content:
            raise UnprocessableError(
                "The uploaded file is empty", code="SYLLABUS_FILE_EMPTY"
            )
        if len(content) > max_bytes:
            raise UnprocessableError(
                f"The PDF is larger than the {self.settings.max_syllabus_upload_mb} MB limit",
                code="SYLLABUS_FILE_TOO_LARGE",
            )
        if not content.startswith(b"%PDF-"):
            raise UnprocessableError(
                "Only PDF files are accepted", code="SYLLABUS_FILE_INVALID"
            )

        checksum = hashlib.sha256(content).hexdigest()
        if self.documents.get_by_checksum(checksum) is not None:
            raise ConflictError(
                "This syllabus PDF has already been uploaded",
                code="SYLLABUS_DOCUMENT_EXISTS",
            )

        document_id = uuid.uuid4()
        storage_path = f"{document_id}.pdf"
        target = self.settings.syllabus_storage_dir / storage_path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(content)

        document = SyllabusDocument(
            id=document_id,
            semester_id=semester_id,
            title=title.strip(),
            original_filename=(file.filename or "syllabus.pdf")[:255],
            storage_path=storage_path,
            checksum=checksum,
            file_size=len(content),
        )
        self.documents.add(document)
        try:
            commit_or_conflict(
                self.db,
                "This syllabus PDF has already been uploaded",
                code="SYLLABUS_DOCUMENT_EXISTS",
            )
        except Exception:
            target.unlink(missing_ok=True)
            raise
        return document

    def delete_document(self, document_id: uuid.UUID) -> None:
        document = self.get_document(document_id)
        file_path = self.file_path(document)
        artifact_path = self.artifact_path(document)
        self.documents.delete(document)
        commit_or_conflict(
            self.db,
            "The syllabus document is still referenced by other records",
            code="SYLLABUS_DOCUMENT_IN_USE",
        )
        file_path.unlink(missing_ok=True)
        artifact_path.unlink(missing_ok=True)

    # ---- structured sections ---------------------------------------------
    def list_sections(self, document_id: uuid.UUID) -> list[SyllabusSection]:
        document = self.get_document(document_id)
        return self.sections.list_by_document(document.id)

    def list_all_sections(
        self,
        *,
        subject_id: uuid.UUID | None = None,
        semester_id: uuid.UUID | None = None,
        status: SyllabusSectionStatus | None = SyllabusSectionStatus.VERIFIED,
    ) -> list[SyllabusSection]:
        return self.sections.list(
            subject_id=subject_id, semester_id=semester_id, status=status
        )

    def parse_document(self, document_id: uuid.UUID) -> list[SyllabusSection]:
        """Parse the extracted text into subject sections, units and topics.

        Re-parsing replaces draft sections but is refused when verified
        sections exist, so a reviewed structure cannot be silently destroyed.
        """
        document = self.get_document(document_id)
        if document.status not in (
            SyllabusDocumentStatus.READY_FOR_REVIEW,
            SyllabusDocumentStatus.VERIFIED,
        ):
            raise UnprocessableError(
                "Extract the PDF text before parsing its structure",
                code="SYLLABUS_NOT_EXTRACTED",
            )

        artifact = self.artifact_path(document)
        if not artifact.exists():
            raise NotFoundError(
                "The extracted text artifact is missing; run extraction again",
                code="SYLLABUS_ARTIFACT_MISSING",
            )

        existing = self.sections.list_by_document(document.id)
        if any(section.status is SyllabusSectionStatus.VERIFIED for section in existing):
            raise ConflictError(
                "Verified sections exist for this document; upload a new revision instead",
                code="SYLLABUS_SECTIONS_VERIFIED",
            )

        pages = json.loads(artifact.read_text(encoding="utf-8")).get("pages", [])
        parsed_sections = parse_pages(pages)
        if not parsed_sections:
            raise UnprocessableError(
                "No subject sections could be detected in this PDF",
                code="SYLLABUS_PARSE_EMPTY",
            )

        for section in existing:
            self.db.delete(section)

        for parsed_section in parsed_sections:
            section = SyllabusSection(document_id=document.id, title=parsed_section.title)
            for unit_position, parsed_unit in enumerate(parsed_section.units):
                unit = SyllabusUnit(
                    number=parsed_unit.number,
                    title=parsed_unit.title,
                    description=parsed_unit.description or None,
                    position=unit_position,
                )
                for topic_position, topic_name in enumerate(parsed_unit.topics):
                    unit.topics.append(
                        SyllabusTopic(name=topic_name[:300], position=topic_position)
                    )
                section.units.append(unit)
            self.sections.add(section)

        commit_or_conflict(
            self.db,
            "The parsed structure conflicts with existing syllabus data",
            code="SYLLABUS_PARSE_CONFLICT",
        )
        return self.sections.list_by_document(document.id)

    # ---- review and verification ------------------------------------------
    def get_section(self, section_id: uuid.UUID) -> SyllabusSection:
        section = self.sections.get(section_id)
        if section is None:
            raise NotFoundError(
                f"Syllabus section '{section_id}' was not found",
                code="SYLLABUS_SECTION_NOT_FOUND",
            )
        return section

    @staticmethod
    def _ensure_draft(section: SyllabusSection) -> None:
        if section.status is SyllabusSectionStatus.VERIFIED:
            raise ConflictError(
                "Verified sections are read-only; upload a new document revision to change them",
                code="SYLLABUS_SECTION_VERIFIED",
            )

    def update_section(
        self, section_id: uuid.UUID, payload: SyllabusSectionUpdate
    ) -> SyllabusSection:
        section = self.get_section(section_id)
        self._ensure_draft(section)
        data = payload.model_dump(exclude_unset=True)
        if data.get("subject_id") is not None and self.subjects.get(data["subject_id"]) is None:
            raise NotFoundError(
                f"Subject '{data['subject_id']}' was not found", code="SUBJECT_NOT_FOUND"
            )
        for field, value in data.items():
            setattr(section, field, value)
        commit_or_conflict(
            self.db,
            "Another section of this document is already linked to that subject",
            code="SYLLABUS_SECTION_SUBJECT_EXISTS",
        )
        return self.sections.get(section.id)

    def delete_section(self, section_id: uuid.UUID) -> None:
        section = self.get_section(section_id)
        self._ensure_draft(section)
        self.db.delete(section)
        commit_or_conflict(
            self.db, "The section is still referenced by other records", code="SYLLABUS_SECTION_IN_USE"
        )

    def verify_section(self, section_id: uuid.UUID) -> SyllabusSection:
        section = self.get_section(section_id)
        if section.status is SyllabusSectionStatus.VERIFIED:
            raise ConflictError(
                "The section is already verified", code="SYLLABUS_SECTION_ALREADY_VERIFIED"
            )
        if section.subject_id is None:
            raise UnprocessableError(
                "Assign a subject before verifying the section",
                code="SYLLABUS_SECTION_SUBJECT_REQUIRED",
            )
        if not section.units:
            raise UnprocessableError(
                "The section needs at least one unit before it can be verified",
                code="SYLLABUS_SECTION_EMPTY",
            )

        document = self.get_document(section.document_id)
        others = [
            item for item in self.sections.list_by_document(document.id) if item.id != section.id
        ]
        section.status = SyllabusSectionStatus.VERIFIED
        section.verified_at = datetime.now(timezone.utc)
        if all(item.status is SyllabusSectionStatus.VERIFIED for item in others):
            document.status = SyllabusDocumentStatus.VERIFIED
        self.db.commit()
        return self.sections.get(section.id)

    def add_unit(self, section_id: uuid.UUID, payload: SyllabusUnitCreate) -> SyllabusUnit:
        section = self.get_section(section_id)
        self._ensure_draft(section)
        unit = SyllabusUnit(
            section_id=section.id,
            number=payload.number,
            title=payload.title,
            description=payload.description,
            position=payload.number,
        )
        self.db.add(unit)
        commit_or_conflict(
            self.db,
            "This section already has a unit with that number",
            code="SYLLABUS_UNIT_NUMBER_EXISTS",
        )
        return unit

    def _get_unit(self, unit_id: uuid.UUID) -> SyllabusUnit:
        unit = self.db.get(SyllabusUnit, unit_id)
        if unit is None:
            raise NotFoundError(f"Syllabus unit '{unit_id}' was not found", code="SYLLABUS_UNIT_NOT_FOUND")
        return unit

    def update_unit(self, unit_id: uuid.UUID, payload: SyllabusUnitUpdate) -> SyllabusUnit:
        unit = self._get_unit(unit_id)
        self._ensure_draft(unit.section)
        for field, value in payload.model_dump(exclude_unset=True).items():
            setattr(unit, field, value)
        commit_or_conflict(
            self.db,
            "This section already has a unit with that number",
            code="SYLLABUS_UNIT_NUMBER_EXISTS",
        )
        return unit

    def delete_unit(self, unit_id: uuid.UUID) -> None:
        unit = self._get_unit(unit_id)
        self._ensure_draft(unit.section)
        self.db.delete(unit)
        self.db.commit()

    def add_topic(self, unit_id: uuid.UUID, payload: SyllabusTopicCreate) -> SyllabusTopic:
        unit = self._get_unit(unit_id)
        self._ensure_draft(unit.section)
        topic = SyllabusTopic(
            unit_id=unit.id,
            name=payload.name,
            description=payload.description,
            position=len(unit.topics),
        )
        self.db.add(topic)
        self.db.commit()
        return topic

    def _get_topic(self, topic_id: uuid.UUID) -> SyllabusTopic:
        topic = self.db.get(SyllabusTopic, topic_id)
        if topic is None:
            raise NotFoundError(f"Syllabus topic '{topic_id}' was not found", code="SYLLABUS_TOPIC_NOT_FOUND")
        return topic

    def update_topic(self, topic_id: uuid.UUID, payload: SyllabusTopicUpdate) -> SyllabusTopic:
        topic = self._get_topic(topic_id)
        self._ensure_draft(topic.unit.section)
        for field, value in payload.model_dump(exclude_unset=True).items():
            setattr(topic, field, value)
        self.db.commit()
        return topic

    def delete_topic(self, topic_id: uuid.UUID) -> None:
        topic = self._get_topic(topic_id)
        self._ensure_draft(topic.unit.section)
        self.db.delete(topic)
        self.db.commit()
