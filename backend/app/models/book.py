from __future__ import annotations

import uuid
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, ForeignKey, SmallInteger, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.types import JSON

from app.db.base import Base, TimestampMixin, UUIDPrimaryKeyMixin
from app.models.enums import BookCopyStatus

if TYPE_CHECKING:
    from app.models.author import Author
    from app.models.book_copy import BookCopy
    from app.models.subject import Subject

# JSON on every dialect, JSONB on PostgreSQL (indexable with GIN later).
keywords_type = JSON().with_variant(JSONB(), "postgresql")


class Book(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "books"
    __table_args__ = (
        CheckConstraint(
            "publication_year IS NULL OR (publication_year BETWEEN 1000 AND 2100)",
            name="ck_books_publication_year",
        ),
    )

    isbn: Mapped[str | None] = mapped_column(String(20), unique=True)
    title: Mapped[str] = mapped_column(String(300), nullable=False, index=True)
    subtitle: Mapped[str | None] = mapped_column(String(300))
    publisher: Mapped[str | None] = mapped_column(String(200))
    edition: Mapped[str | None] = mapped_column(String(50))
    publication_year: Mapped[int | None] = mapped_column(SmallInteger)
    description: Mapped[str | None] = mapped_column(Text)
    language: Mapped[str] = mapped_column(String(50), nullable=False, default="English")
    cover_image_url: Mapped[str | None] = mapped_column(Text)
    keywords: Mapped[list[str]] = mapped_column(keywords_type, nullable=False, default=list)
    subject_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("subjects.id", ondelete="SET NULL"), index=True
    )

    subject: Mapped[Subject | None] = relationship(back_populates="books")
    author_links: Mapped[list[BookAuthor]] = relationship(
        back_populates="book",
        cascade="all, delete-orphan",
        order_by="BookAuthor.author_order",
    )
    # passive_deletes="all": let the database RESTRICT rule decide what happens
    # to copies; the ORM must never silently detach or delete them.
    copies: Mapped[list[BookCopy]] = relationship(back_populates="book", passive_deletes="all")

    @property
    def authors(self) -> list[Author]:
        return [link.author for link in self.author_links]

    @property
    def total_copies(self) -> int:
        return len(self.copies)

    @property
    def available_copies(self) -> int:
        return sum(1 for copy in self.copies if copy.status is BookCopyStatus.AVAILABLE)


class BookAuthor(Base):
    """Explicit association object so author order can be stored."""

    __tablename__ = "book_authors"

    book_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("books.id", ondelete="CASCADE"), primary_key=True
    )
    author_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("authors.id", ondelete="RESTRICT"), primary_key=True, index=True
    )
    author_order: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=1)

    book: Mapped[Book] = relationship(back_populates="author_links")
    author: Mapped[Author] = relationship(back_populates="book_links")
