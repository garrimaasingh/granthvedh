from __future__ import annotations

import uuid

from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, NotFoundError, UnprocessableError
from app.db.transactions import commit_or_conflict
from app.models.book import Book, BookAuthor
from app.models.book_copy import BookCopy
from app.models.enums import BookCopyStatus
from app.models.library import Shelf
from app.repositories.author_repository import AuthorRepository
from app.repositories.book_repository import BookRepository
from app.repositories.copy_repository import CopyRepository
from app.repositories.location_repository import LocationRepository
from app.repositories.subject_repository import SubjectRepository
from app.schemas.book import BookCreate, BookUpdate
from app.schemas.book_copy import BookCopyCreate, BookCopyUpdate


class BookService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.books = BookRepository(db)
        self.authors = AuthorRepository(db)
        self.subjects = SubjectRepository(db)
        self.copies = CopyRepository(db)
        self.locations = LocationRepository(db)

    # ---- books -----------------------------------------------------------
    def get_book(self, book_id: uuid.UUID) -> Book:
        book = self.books.get(book_id)
        if book is None:
            raise NotFoundError(f"Book '{book_id}' was not found", code="BOOK_NOT_FOUND")
        return book

    def list_books(
        self,
        *,
        q: str | None = None,
        subject_id: uuid.UUID | None = None,
        author_id: uuid.UUID | None = None,
        available_only: bool = False,
        page: int = 1,
        page_size: int = 20,
        sort: str = "title",
    ) -> tuple[list[Book], int]:
        return self.books.list(
            q=q,
            subject_id=subject_id,
            author_id=author_id,
            available_only=available_only,
            page=page,
            page_size=page_size,
            sort=sort,
        )

    def create_book(self, payload: BookCreate) -> Book:
        if payload.isbn is not None and self.books.get_by_isbn(payload.isbn) is not None:
            raise ConflictError(
                "A book with this ISBN already exists", code="ISBN_ALREADY_EXISTS"
            )
        if payload.subject_id is not None and self.subjects.get(payload.subject_id) is None:
            raise NotFoundError(
                f"Subject '{payload.subject_id}' was not found", code="SUBJECT_NOT_FOUND"
            )
        book = Book(**payload.model_dump(exclude={"author_ids"}))
        self._set_authors(book, payload.author_ids)
        self.books.add(book)
        commit_or_conflict(self.db, "The book conflicts with existing catalogue data", code="BOOK_CONFLICT")
        return self.get_book(book.id)

    def update_book(self, book_id: uuid.UUID, payload: BookUpdate) -> Book:
        book = self.get_book(book_id)
        data = payload.model_dump(exclude_unset=True, exclude={"author_ids"})

        if data.get("isbn") is not None:
            existing = self.books.get_by_isbn(data["isbn"])
            if existing is not None and existing.id != book.id:
                raise ConflictError(
                    "A book with this ISBN already exists", code="ISBN_ALREADY_EXISTS"
                )
        if data.get("subject_id") is not None and self.subjects.get(data["subject_id"]) is None:
            raise NotFoundError(
                f"Subject '{data['subject_id']}' was not found", code="SUBJECT_NOT_FOUND"
            )

        for field, value in data.items():
            setattr(book, field, value)
        if payload.author_ids is not None:
            self._set_authors(book, payload.author_ids)

        commit_or_conflict(self.db, "The book conflicts with existing catalogue data", code="BOOK_CONFLICT")
        return self.get_book(book.id)

    def delete_book(self, book_id: uuid.UUID) -> None:
        book = self.get_book(book_id)
        if self.books.count_copies(book_id) > 0:
            raise ConflictError(
                "The book still has physical copies; remove or reassign them first",
                code="BOOK_HAS_COPIES",
            )
        self.books.delete(book)
        commit_or_conflict(self.db, "The book is still referenced by other records", code="BOOK_IN_USE")

    def _set_authors(self, book: Book, author_ids: list[uuid.UUID]) -> None:
        if len(set(author_ids)) != len(author_ids):
            raise UnprocessableError(
                "An author cannot be listed more than once for the same book",
                code="DUPLICATE_AUTHOR",
            )
        authors = self.authors.get_many(author_ids)
        missing = [str(author_id) for author_id in author_ids if author_id not in authors]
        if missing:
            raise NotFoundError(
                f"Author(s) not found: {', '.join(missing)}", code="AUTHOR_NOT_FOUND"
            )
        book.author_links = [
            BookAuthor(author=authors[author_id], author_order=order)
            for order, author_id in enumerate(author_ids, start=1)
        ]

    # ---- physical copies -------------------------------------------------
    def list_copies(self, book_id: uuid.UUID) -> list[BookCopy]:
        self.get_book(book_id)
        return self.copies.list_by_book(book_id)

    def add_copy(self, book_id: uuid.UUID, payload: BookCopyCreate) -> BookCopy:
        book = self.get_book(book_id)
        if self.copies.get_by_accession(payload.accession_number) is not None:
            raise ConflictError(
                "A copy with this accession number already exists",
                code="ACCESSION_NUMBER_EXISTS",
            )
        if payload.shelf_id is not None and self.locations.get(Shelf, payload.shelf_id) is None:
            raise NotFoundError(
                f"Shelf '{payload.shelf_id}' was not found", code="SHELF_NOT_FOUND"
            )
        if payload.status is BookCopyStatus.AVAILABLE and payload.shelf_id is None:
            raise UnprocessableError(
                "Assign a shelf before marking a copy as available",
                code="SHELF_REQUIRED_FOR_AVAILABLE",
            )
        copy = BookCopy(book_id=book.id, **payload.model_dump())
        self.copies.add(copy)
        commit_or_conflict(
            self.db, "The copy conflicts with existing inventory data", code="COPY_CONFLICT"
        )
        return self.get_copy(copy.id)

    def get_copy(self, copy_id: uuid.UUID) -> BookCopy:
        copy = self.copies.get(copy_id)
        if copy is None:
            raise NotFoundError(f"Book copy '{copy_id}' was not found", code="COPY_NOT_FOUND")
        return copy

    def update_copy(self, copy_id: uuid.UUID, payload: BookCopyUpdate) -> BookCopy:
        copy = self.get_copy(copy_id)
        data = payload.model_dump(exclude_unset=True)

        resulting_status = data.get("status", copy.status)
        resulting_shelf_id = data.get("shelf_id", copy.shelf_id)
        if resulting_status is BookCopyStatus.AVAILABLE and resulting_shelf_id is None:
            raise UnprocessableError(
                "Assign a shelf before marking a copy as available",
                code="SHELF_REQUIRED_FOR_AVAILABLE",
            )
        if data.get("shelf_id") is not None and self.locations.get(Shelf, data["shelf_id"]) is None:
            raise NotFoundError(
                f"Shelf '{data['shelf_id']}' was not found", code="SHELF_NOT_FOUND"
            )

        for field, value in data.items():
            setattr(copy, field, value)
        commit_or_conflict(
            self.db, "The copy conflicts with existing inventory data", code="COPY_CONFLICT"
        )
        return self.get_copy(copy.id)

    def delete_copy(self, copy_id: uuid.UUID) -> None:
        copy = self.get_copy(copy_id)
        self.copies.delete(copy)
        commit_or_conflict(self.db, "The copy is still referenced by other records", code="COPY_IN_USE")
