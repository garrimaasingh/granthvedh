from __future__ import annotations

import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.book_copy import BookCopy
from app.models.library import Floor, Rack, Section, Shelf

_LOCATION_OPTIONS = (
    selectinload(BookCopy.shelf)
    .selectinload(Shelf.rack)
    .selectinload(Rack.section)
    .selectinload(Section.floor)
    .selectinload(Floor.library),
)


class CopyRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, copy_id: uuid.UUID) -> BookCopy | None:
        stmt = (
            select(BookCopy)
            .where(BookCopy.id == copy_id)
            .options(*_LOCATION_OPTIONS)
            .execution_options(populate_existing=True)
        )
        return self.db.scalars(stmt).first()

    def get_by_accession(self, accession_number: str) -> BookCopy | None:
        return self.db.scalars(
            select(BookCopy).where(BookCopy.accession_number == accession_number)
        ).first()

    def list_by_book(self, book_id: uuid.UUID) -> list[BookCopy]:
        stmt = (
            select(BookCopy)
            .where(BookCopy.book_id == book_id)
            .options(*_LOCATION_OPTIONS)
            .order_by(BookCopy.accession_number)
        )
        return list(self.db.scalars(stmt).all())

    def add(self, copy: BookCopy) -> BookCopy:
        self.db.add(copy)
        return copy

    def delete(self, copy: BookCopy) -> None:
        self.db.delete(copy)
