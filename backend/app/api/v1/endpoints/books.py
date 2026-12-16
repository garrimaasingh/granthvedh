import uuid
from typing import Literal

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.schemas.book import BookCreate, BookDetail, BookListItem, BookUpdate
from app.schemas.book_copy import BookCopyCreate, BookCopyRead
from app.schemas.common import Page
from app.services.book_service import BookService

router = APIRouter()


@router.get("", response_model=Page[BookListItem])
def list_books(
    q: str | None = Query(
        default=None,
        description="Search over title, subtitle, author, ISBN, publisher, subject and description.",
    ),
    subject_id: uuid.UUID | None = None,
    author_id: uuid.UUID | None = None,
    available_only: bool = False,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    sort: Literal[
        "title",
        "-title",
        "publication_year",
        "-publication_year",
        "created_at",
        "-created_at",
    ] = "title",
    db: Session = Depends(get_db),
):
    service = BookService(db)
    items, total = service.list_books(
        q=q,
        subject_id=subject_id,
        author_id=author_id,
        available_only=available_only,
        page=page,
        page_size=page_size,
        sort=sort,
    )
    return Page(items=items, total=total, page=page, page_size=page_size)


@router.post("", response_model=BookDetail, status_code=status.HTTP_201_CREATED)
def create_book(payload: BookCreate, db: Session = Depends(get_db)):
    return BookService(db).create_book(payload)


@router.get("/{book_id}", response_model=BookDetail)
def get_book(book_id: uuid.UUID, db: Session = Depends(get_db)):
    return BookService(db).get_book(book_id)


@router.patch("/{book_id}", response_model=BookDetail)
def update_book(book_id: uuid.UUID, payload: BookUpdate, db: Session = Depends(get_db)):
    return BookService(db).update_book(book_id, payload)


@router.delete("/{book_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_book(book_id: uuid.UUID, db: Session = Depends(get_db)):
    BookService(db).delete_book(book_id)


@router.get("/{book_id}/copies", response_model=list[BookCopyRead])
def list_book_copies(book_id: uuid.UUID, db: Session = Depends(get_db)):
    return BookService(db).list_copies(book_id)


@router.post(
    "/{book_id}/copies",
    response_model=BookCopyRead,
    status_code=status.HTTP_201_CREATED,
)
def add_book_copy(book_id: uuid.UUID, payload: BookCopyCreate, db: Session = Depends(get_db)):
    return BookService(db).add_copy(book_id, payload)
