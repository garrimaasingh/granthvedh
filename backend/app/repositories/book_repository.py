from __future__ import annotations

import uuid

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.models.author import Author
from app.models.book import Book, BookAuthor
from app.models.book_copy import BookCopy
from app.models.enums import BookCopyStatus
from app.models.library import Floor, Rack, Section, Shelf
from app.models.subject import Subject

SORT_ORDERS = {
    "title": Book.title.asc(),
    "-title": Book.title.desc(),
    "publication_year": Book.publication_year.asc().nulls_last(),
    "-publication_year": Book.publication_year.desc().nulls_last(),
    "created_at": Book.created_at.asc(),
    "-created_at": Book.created_at.desc(),
}

_LIST_OPTIONS = (
    selectinload(Book.subject),
    selectinload(Book.author_links).selectinload(BookAuthor.author),
    selectinload(Book.copies),
)

_DETAIL_OPTIONS = (
    selectinload(Book.subject),
    selectinload(Book.author_links).selectinload(BookAuthor.author),
    selectinload(Book.copies)
    .selectinload(BookCopy.shelf)
    .selectinload(Shelf.rack)
    .selectinload(Rack.section)
    .selectinload(Section.floor)
    .selectinload(Floor.library),
)


class BookRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, book_id: uuid.UUID) -> Book | None:
        stmt = (
            select(Book)
            .where(Book.id == book_id)
            .options(*_DETAIL_OPTIONS)
            .execution_options(populate_existing=True)
        )
        return self.db.scalars(stmt).first()

    def get_by_isbn(self, isbn: str) -> Book | None:
        return self.db.scalars(select(Book).where(Book.isbn == isbn)).first()

    def list(
        self,
        *,
        q: str | None,
        subject_id: uuid.UUID | None,
        author_id: uuid.UUID | None,
        available_only: bool,
        page: int,
        page_size: int,
        sort: str,
    ) -> tuple[list[Book], int]:
        filters = self._filters(
            q=q,
            subject_id=subject_id,
            author_id=author_id,
            available_only=available_only,
        )
        total = self.db.scalar(select(func.count()).select_from(Book).where(*filters)) or 0
        stmt = (
            select(Book)
            .where(*filters)
            .options(*_LIST_OPTIONS)
            .order_by(SORT_ORDERS.get(sort, SORT_ORDERS["title"]), Book.id)
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        return list(self.db.scalars(stmt).all()), total

    @staticmethod
    def _filters(
        *,
        q: str | None,
        subject_id: uuid.UUID | None,
        author_id: uuid.UUID | None,
        available_only: bool,
    ) -> list:
        filters: list = []
        if subject_id is not None:
            filters.append(Book.subject_id == subject_id)
        if author_id is not None:
            filters.append(Book.author_links.any(BookAuthor.author_id == author_id))
        if q and q.strip():
            pattern = f"%{q.strip()}%"
            filters.append(
                or_(
                    Book.title.ilike(pattern),
                    Book.subtitle.ilike(pattern),
                    Book.isbn.ilike(pattern),
                    Book.publisher.ilike(pattern),
                    Book.description.ilike(pattern),
                    Book.subject.has(Subject.name.ilike(pattern)),
                    Book.author_links.any(BookAuthor.author.has(Author.name.ilike(pattern))),
                )
            )
        if available_only:
            filters.append(Book.copies.any(BookCopy.status == BookCopyStatus.AVAILABLE))
        return filters

    def add(self, book: Book) -> Book:
        self.db.add(book)
        return book

    def delete(self, book: Book) -> None:
        self.db.delete(book)

    def count_copies(self, book_id: uuid.UUID) -> int:
        return (
            self.db.scalar(
                select(func.count()).select_from(BookCopy).where(BookCopy.book_id == book_id)
            )
            or 0
        )
