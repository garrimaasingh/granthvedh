from uuid import UUID

from pydantic import BaseModel, Field

from app.schemas.common import ORMModel


class AuthorCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    bio: str | None = None


class AuthorUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    bio: str | None = None


class AuthorRead(ORMModel):
    id: UUID
    name: str
    bio: str | None
