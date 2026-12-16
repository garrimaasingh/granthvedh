from uuid import UUID

from pydantic import BaseModel, Field, model_validator

from app.models.enums import BookCopyStatus
from app.schemas.common import ORMModel


class LocationPath(BaseModel):
    library_id: UUID
    library: str
    floor_id: UUID
    floor: str
    section_id: UUID
    section: str
    rack_id: UUID
    rack: str
    shelf_id: UUID
    shelf: str


class BookCopyCreate(BaseModel):
    accession_number: str = Field(min_length=1, max_length=50)
    shelf_id: UUID | None = None
    status: BookCopyStatus = BookCopyStatus.PROCESSING
    condition: str | None = Field(default=None, max_length=50)
    notes: str | None = None

    @model_validator(mode="after")
    def available_requires_shelf(self) -> "BookCopyCreate":
        if self.status is BookCopyStatus.AVAILABLE and self.shelf_id is None:
            raise ValueError("A copy must have a shelf assigned before it can be marked available")
        return self


class BookCopyUpdate(BaseModel):
    shelf_id: UUID | None = None
    status: BookCopyStatus | None = None
    condition: str | None = Field(default=None, max_length=50)
    notes: str | None = None

    @model_validator(mode="after")
    def available_requires_shelf(self) -> "BookCopyUpdate":
        shelf_cleared = "shelf_id" in self.model_fields_set and self.shelf_id is None
        if self.status is BookCopyStatus.AVAILABLE and shelf_cleared:
            raise ValueError("A copy must have a shelf assigned before it can be marked available")
        return self


class BookCopyRead(ORMModel):
    id: UUID
    book_id: UUID
    accession_number: str
    status: BookCopyStatus
    condition: str | None
    notes: str | None
    shelf_id: UUID | None
    location: LocationPath | None
