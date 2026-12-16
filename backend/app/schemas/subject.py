from uuid import UUID

from pydantic import BaseModel, Field

from app.schemas.common import ORMModel


class SubjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    code: str | None = Field(default=None, max_length=20)
    description: str | None = None


class SubjectUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    code: str | None = Field(default=None, max_length=20)
    description: str | None = None


class SubjectRead(ORMModel):
    id: UUID
    name: str
    code: str | None
    description: str | None
