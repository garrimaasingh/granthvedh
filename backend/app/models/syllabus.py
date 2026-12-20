from __future__ import annotations

import enum
import uuid
from datetime import datetime

from sqlalchemy import (
    BigInteger,
    DateTime,
    ForeignKey,
    Integer,
    SmallInteger,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy import Enum as SAEnum
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class SyllabusDocumentStatus(str, enum.Enum):
    UPLOADED = "uploaded"
    PROCESSING = "processing"
    READY_FOR_REVIEW = "ready_for_review"
    VERIFIED = "verified"
    FAILED = "failed"


syllabus_status_type = SAEnum(
    SyllabusDocumentStatus,
    name="syllabus_document_status",
    native_enum=False,
    length=20,
    create_constraint=True,
    values_callable=lambda enum_class: [member.value for member in enum_class],
)


class SyllabusDocument(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """An uploaded syllabus PDF.

    The record is file-level: one PDF may cover several subjects, so the
    structured subject sections (next increment) will reference this document
    rather than the other way round.
    """

    __tablename__ = "syllabus_documents"

    semester_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("semesters.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    storage_path: Mapped[str] = mapped_column(String(500), nullable=False)
    checksum: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    file_size: Mapped[int] = mapped_column(BigInteger, nullable=False)
    page_count: Mapped[int | None] = mapped_column(Integer)
    status: Mapped[SyllabusDocumentStatus] = mapped_column(
        syllabus_status_type, nullable=False, default=SyllabusDocumentStatus.UPLOADED
    )
    extraction_method: Mapped[str | None] = mapped_column(String(20))
    error_message: Mapped[str | None] = mapped_column(Text)
    processed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    sections: Mapped[list[SyllabusSection]] = relationship(
        back_populates="document",
        cascade="all, delete-orphan",
        order_by="SyllabusSection.title",
    )


class SyllabusSectionStatus(str, enum.Enum):
    DRAFT = "draft"
    VERIFIED = "verified"


syllabus_section_status_type = SAEnum(
    SyllabusSectionStatus,
    name="syllabus_section_status",
    native_enum=False,
    length=20,
    create_constraint=True,
    values_callable=lambda enum_class: [member.value for member in enum_class],
)


class SyllabusSection(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """One subject's part of an uploaded syllabus document.

    A single PDF can contain several subjects, so sections are the unit of
    review and verification: a section is linked to a Subject and only becomes
    authoritative for (subject, semester) once verified.
    """

    __tablename__ = "syllabus_sections"
    __table_args__ = (
        UniqueConstraint(
            "document_id", "subject_id", name="uq_syllabus_sections_document_subject"
        ),
    )

    document_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("syllabus_documents.id", ondelete="CASCADE"), nullable=False, index=True
    )
    subject_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("subjects.id", ondelete="RESTRICT"), index=True
    )
    title: Mapped[str] = mapped_column(String(300), nullable=False)
    status: Mapped[SyllabusSectionStatus] = mapped_column(
        syllabus_section_status_type, nullable=False, default=SyllabusSectionStatus.DRAFT
    )
    verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    document: Mapped[SyllabusDocument] = relationship(back_populates="sections")
    units: Mapped[list[SyllabusUnit]] = relationship(
        back_populates="section",
        cascade="all, delete-orphan",
        order_by="SyllabusUnit.position",
    )


class SyllabusUnit(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "syllabus_units"
    __table_args__ = (
        UniqueConstraint("section_id", "number", name="uq_syllabus_units_section_number"),
    )

    section_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("syllabus_sections.id", ondelete="CASCADE"), nullable=False, index=True
    )
    number: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    title: Mapped[str] = mapped_column(String(300), nullable=False)
    description: Mapped[str | None] = mapped_column(Text)
    position: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=0)

    section: Mapped[SyllabusSection] = relationship(back_populates="units")
    topics: Mapped[list[SyllabusTopic]] = relationship(
        back_populates="unit",
        cascade="all, delete-orphan",
        order_by="SyllabusTopic.position",
    )


class SyllabusTopic(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "syllabus_topics"

    unit_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("syllabus_units.id", ondelete="CASCADE"), nullable=False, index=True
    )
    parent_topic_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("syllabus_topics.id", ondelete="CASCADE"), index=True
    )
    name: Mapped[str] = mapped_column(String(300), nullable=False)
    description: Mapped[str | None] = mapped_column(Text)
    position: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=0)

    unit: Mapped[SyllabusUnit] = relationship(back_populates="topics")
