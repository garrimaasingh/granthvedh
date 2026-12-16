import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.schemas.subject import SubjectCreate, SubjectRead, SubjectUpdate
from app.services.subject_service import SubjectService

router = APIRouter()


@router.get("", response_model=list[SubjectRead])
def list_subjects(db: Session = Depends(get_db)):
    return SubjectService(db).list_subjects()


@router.post("", response_model=SubjectRead, status_code=status.HTTP_201_CREATED)
def create_subject(payload: SubjectCreate, db: Session = Depends(get_db)):
    return SubjectService(db).create_subject(payload)


@router.get("/{subject_id}", response_model=SubjectRead)
def get_subject(subject_id: uuid.UUID, db: Session = Depends(get_db)):
    return SubjectService(db).get_subject(subject_id)


@router.patch("/{subject_id}", response_model=SubjectRead)
def update_subject(subject_id: uuid.UUID, payload: SubjectUpdate, db: Session = Depends(get_db)):
    return SubjectService(db).update_subject(subject_id, payload)


@router.delete("/{subject_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_subject(subject_id: uuid.UUID, db: Session = Depends(get_db)):
    SubjectService(db).delete_subject(subject_id)
