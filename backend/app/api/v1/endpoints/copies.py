import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.schemas.book_copy import BookCopyRead, BookCopyUpdate
from app.services.book_service import BookService

router = APIRouter()


@router.get("/{copy_id}", response_model=BookCopyRead)
def get_copy(copy_id: uuid.UUID, db: Session = Depends(get_db)):
    return BookService(db).get_copy(copy_id)


@router.patch("/{copy_id}", response_model=BookCopyRead)
def update_copy(copy_id: uuid.UUID, payload: BookCopyUpdate, db: Session = Depends(get_db)):
    return BookService(db).update_copy(copy_id, payload)


@router.delete("/{copy_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_copy(copy_id: uuid.UUID, db: Session = Depends(get_db)):
    BookService(db).delete_copy(copy_id)
