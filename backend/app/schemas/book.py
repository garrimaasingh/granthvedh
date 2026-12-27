from uuid import UUID

from pydantic import BaseModel, Field

from app.schemas.author import AuthorRead
from app.schemas.book_copy import BookCopyRead
from app.schemas.common import ORMModel
from app.schemas.subject import SubjectRead


class BookCreate(BaseModel):
    title: str = Field(min_length=1, max_length=300)
    subtitle: str | None = Field(default=None, max_length=300)
    isbn: str | None = Field(default=None, max_length=20)
    publisher: str | None = Field(default=None, max_length=200)
    edition: str | None = Field(default=None, max_length=50)
    publication_year: int | None = Field(default=None, ge=1000, le=2100)
    description: str | None = None
    language: str = Field(default="English", min_length=1, max_length=50)
    cover_image_url: str | None = None
    keywords: list[str] = Field(default_factory=list)
    subject_id: UUID | None = None
    author_ids: list[UUID] = Field(default_factory=list)


class BookUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=300)
    subtitle: str | None = Field(default=None, max_length=300)
    isbn: str | None = Field(default=None, max_length=20)
    publisher: str | None = Field(default=None, max_length=200)
    edition: str | None = Field(default=None, max_length=50)
    publication_year: int | None = Field(default=None, ge=1000, le=2100)
    description: str | None = None
    language: str | None = Field(default=None, min_length=1, max_length=50)
    cover_image_url: str | None = None
    keywords: list[str] | None = None
    subject_id: UUID | None = None
    author_ids: list[UUID] | None = None


class BookListItem(ORMModel):
    id: UUID
    title: str
    subtitle: str | None
    isbn: str | None
    publisher: str | None
    edition: str | None
    publication_year: int | None
    language: str
    cover_image_url: str | None
    subject: SubjectRead | None
    authors: list[AuthorRead]
    total_copies: int
    available_copies: int


class BookDetail(BookListItem):
    description: str | None
    keywords: list[str]
    copies: list[BookCopyRead]


class BookImportRowError(BaseModel):
    row: int
    message: str


class BookImportResult(BaseModel):
    created: int
    total_rows: int
    failed: list[BookImportRowError]
