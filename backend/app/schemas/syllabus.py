from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field

from app.models.syllabus import SyllabusDocumentStatus, SyllabusSectionStatus
from app.schemas.common import ORMModel


class SyllabusDocumentRead(ORMModel):
    id: UUID
    semester_id: UUID
    title: str
    original_filename: str
    file_size: int
    page_count: int | None
    status: SyllabusDocumentStatus
    extraction_method: str | None
    error_message: str | None
    processed_at: datetime | None


class SyllabusProcessResponse(ORMModel):
    document_id: UUID
    queued: bool


class SyllabusTopicRead(ORMModel):
    id: UUID
    name: str
    description: str | None


class SyllabusUnitRead(ORMModel):
    id: UUID
    section_id: UUID
    number: int
    title: str
    description: str | None
    topics: list[SyllabusTopicRead]


class SyllabusSectionRead(ORMModel):
    id: UUID
    document_id: UUID
    subject_id: UUID | None
    title: str
    status: SyllabusSectionStatus
    verified_at: datetime | None
    units: list[SyllabusUnitRead]


class SyllabusSectionUpdate(BaseModel):
    subject_id: UUID | None = None
    title: str | None = Field(default=None, min_length=1, max_length=300)


class SyllabusUnitCreate(BaseModel):
    number: int = Field(ge=1, le=99)
    title: str = Field(min_length=1, max_length=300)
    description: str | None = None


class SyllabusUnitUpdate(BaseModel):
    number: int | None = Field(default=None, ge=1, le=99)
    title: str | None = Field(default=None, min_length=1, max_length=300)
    description: str | None = None


class SyllabusTopicCreate(BaseModel):
    name: str = Field(min_length=1, max_length=300)
    description: str | None = None


class SyllabusTopicUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=300)
    description: str | None = None
