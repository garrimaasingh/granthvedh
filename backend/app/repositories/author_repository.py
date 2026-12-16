from __future__ import annotations

import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.author import Author
from app.models.book import BookAuthor


class AuthorRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, author_id: uuid.UUID) -> Author | None:
        return self.db.get(Author, author_id)

    def get_by_name(self, name: str) -> Author | None:
        return self.db.scalars(select(Author).where(Author.name == name)).first()

    def get_many(self, author_ids: list[uuid.UUID]) -> dict[uuid.UUID, Author]:
        if not author_ids:
            return {}
        authors = self.db.scalars(select(Author).where(Author.id.in_(author_ids))).all()
        return {author.id: author for author in authors}

    def list(self) -> list[Author]:
        return list(self.db.scalars(select(Author).order_by(Author.name)).all())

    def add(self, author: Author) -> Author:
        self.db.add(author)
        return author

    def delete(self, author: Author) -> None:
        self.db.delete(author)

    def count_book_links(self, author_id: uuid.UUID) -> int:
        return (
            self.db.scalar(
                select(func.count())
                .select_from(BookAuthor)
                .where(BookAuthor.author_id == author_id)
            )
            or 0
        )
