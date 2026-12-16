from uuid import UUID

from pydantic import BaseModel, Field

from app.schemas.common import ORMModel


class LibraryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    code: str | None = Field(default=None, max_length=20)
    address: str | None = None


class LibraryUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=150)
    code: str | None = Field(default=None, max_length=20)
    address: str | None = None


class LibraryRead(ORMModel):
    id: UUID
    name: str
    code: str | None
    address: str | None


class FloorCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    level: int = Field(ge=0)


class FloorUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=100)
    level: int | None = Field(default=None, ge=0)


class FloorRead(ORMModel):
    id: UUID
    library_id: UUID
    name: str
    level: int


class SectionCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    code: str | None = Field(default=None, max_length=20)


class SectionUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=100)
    code: str | None = Field(default=None, max_length=20)


class SectionRead(ORMModel):
    id: UUID
    floor_id: UUID
    name: str
    code: str | None


class RackCreate(BaseModel):
    code: str = Field(min_length=1, max_length=20)
    description: str | None = None


class RackUpdate(BaseModel):
    code: str | None = Field(default=None, min_length=1, max_length=20)
    description: str | None = None


class RackRead(ORMModel):
    id: UUID
    section_id: UUID
    code: str
    description: str | None


class ShelfCreate(BaseModel):
    code: str = Field(min_length=1, max_length=20)
    capacity: int | None = Field(default=None, gt=0)


class ShelfUpdate(BaseModel):
    code: str | None = Field(default=None, min_length=1, max_length=20)
    capacity: int | None = Field(default=None, gt=0)


class ShelfRead(ORMModel):
    id: UUID
    rack_id: UUID
    code: str
    capacity: int | None
