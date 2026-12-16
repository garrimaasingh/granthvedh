import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.schemas.author import AuthorCreate, AuthorRead, AuthorUpdate
from app.services.author_service import AuthorService

router = APIRouter()


@router.get("", response_model=list[AuthorRead])
def list_authors(db: Session = Depends(get_db)):
    return AuthorService(db).list_authors()


@router.post("", response_model=AuthorRead, status_code=status.HTTP_201_CREATED)
def create_author(payload: AuthorCreate, db: Session = Depends(get_db)):
    return AuthorService(db).create_author(payload)


@router.get("/{author_id}", response_model=AuthorRead)
def get_author(author_id: uuid.UUID, db: Session = Depends(get_db)):
    return AuthorService(db).get_author(author_id)


@router.patch("/{author_id}", response_model=AuthorRead)
def update_author(author_id: uuid.UUID, payload: AuthorUpdate, db: Session = Depends(get_db)):
    return AuthorService(db).update_author(author_id, payload)


@router.delete("/{author_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_author(author_id: uuid.UUID, db: Session = Depends(get_db)):
    AuthorService(db).delete_author(author_id)
