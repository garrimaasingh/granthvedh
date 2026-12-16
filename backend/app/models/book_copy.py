from __future__ import annotations

import uuid
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, ForeignKey, Index, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin, UUIDPrimaryKeyMixin
from app.models.enums import BookCopyStatus, book_copy_status_type

if TYPE_CHECKING:
    from app.models.book import Book
    from app.models.library import Shelf


class BookCopy(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """A single physical copy of a book, separately located and tracked."""

    __tablename__ = "book_copies"
    __table_args__ = (
        CheckConstraint(
            "status <> 'available' OR shelf_id IS NOT NULL",
            name="ck_book_copies_available_requires_shelf",
        ),
        Index("ix_book_copies_status", "status"),
    )

    book_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("books.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    shelf_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("shelves.id", ondelete="RESTRICT"), index=True
    )
    accession_number: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    status: Mapped[BookCopyStatus] = mapped_column(
        book_copy_status_type, nullable=False, default=BookCopyStatus.PROCESSING
    )
    condition: Mapped[str | None] = mapped_column(String(50))
    notes: Mapped[str | None] = mapped_column(Text)

    book: Mapped[Book] = relationship(back_populates="copies")
    shelf: Mapped[Shelf | None] = relationship(back_populates="copies")

    @property
    def location(self) -> dict[str, object] | None:
        """Full location path, or None when the copy is not shelved yet."""
        if self.shelf is None:
            return None
        rack = self.shelf.rack
        section = rack.section
        floor = section.floor
        library = floor.library
        return {
            "library_id": library.id,
            "library": library.name,
            "floor_id": floor.id,
            "floor": floor.name,
            "section_id": section.id,
            "section": section.name,
            "rack_id": rack.id,
            "rack": rack.code,
            "shelf_id": self.shelf.id,
            "shelf": self.shelf.code,
        }
