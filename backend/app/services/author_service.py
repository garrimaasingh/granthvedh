from __future__ import annotations

import uuid

from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, NotFoundError
from app.db.transactions import commit_or_conflict
from app.models.author import Author
from app.repositories.author_repository import AuthorRepository
from app.schemas.author import AuthorCreate, AuthorUpdate


class AuthorService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.authors = AuthorRepository(db)

    def list_authors(self) -> list[Author]:
        return self.authors.list()

    def get_author(self, author_id: uuid.UUID) -> Author:
        author = self.authors.get(author_id)
        if author is None:
            raise NotFoundError(f"Author '{author_id}' was not found", code="AUTHOR_NOT_FOUND")
        return author

    def create_author(self, payload: AuthorCreate) -> Author:
        if self.authors.get_by_name(payload.name) is not None:
            raise ConflictError(
                "An author with this name already exists", code="AUTHOR_NAME_EXISTS"
            )
        author = Author(**payload.model_dump())
        self.authors.add(author)
        commit_or_conflict(self.db, "The author conflicts with existing data", code="AUTHOR_CONFLICT")
        return author

    def update_author(self, author_id: uuid.UUID, payload: AuthorUpdate) -> Author:
        author = self.get_author(author_id)
        data = payload.model_dump(exclude_unset=True)
        if data.get("name") is not None:
            existing = self.authors.get_by_name(data["name"])
            if existing is not None and existing.id != author.id:
                raise ConflictError(
                    "An author with this name already exists", code="AUTHOR_NAME_EXISTS"
                )
        for field, value in data.items():
            setattr(author, field, value)
        commit_or_conflict(self.db, "The author conflicts with existing data", code="AUTHOR_CONFLICT")
        return author

    def delete_author(self, author_id: uuid.UUID) -> None:
        author = self.get_author(author_id)
        if self.authors.count_book_links(author_id) > 0:
            raise ConflictError(
                "The author is linked to books and cannot be deleted", code="AUTHOR_IN_USE"
            )
        self.authors.delete(author)
        commit_or_conflict(self.db, "The author is still referenced by other records", code="AUTHOR_IN_USE")
