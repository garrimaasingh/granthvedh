from __future__ import annotations

import uuid

from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, NotFoundError
from app.db.transactions import commit_or_conflict
from app.models.subject import Subject
from app.repositories.subject_repository import SubjectRepository
from app.schemas.subject import SubjectCreate, SubjectUpdate


class SubjectService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.subjects = SubjectRepository(db)

    def list_subjects(self) -> list[Subject]:
        return self.subjects.list()

    def get_subject(self, subject_id: uuid.UUID) -> Subject:
        subject = self.subjects.get(subject_id)
        if subject is None:
            raise NotFoundError(f"Subject '{subject_id}' was not found", code="SUBJECT_NOT_FOUND")
        return subject

    def create_subject(self, payload: SubjectCreate) -> Subject:
        if self.subjects.get_by_name(payload.name) is not None:
            raise ConflictError(
                "A subject with this name already exists", code="SUBJECT_NAME_EXISTS"
            )
        subject = Subject(**payload.model_dump())
        self.subjects.add(subject)
        commit_or_conflict(self.db, "The subject conflicts with existing data", code="SUBJECT_CONFLICT")
        return subject

    def update_subject(self, subject_id: uuid.UUID, payload: SubjectUpdate) -> Subject:
        subject = self.get_subject(subject_id)
        data = payload.model_dump(exclude_unset=True)
        if data.get("name") is not None:
            existing = self.subjects.get_by_name(data["name"])
            if existing is not None and existing.id != subject.id:
                raise ConflictError(
                    "A subject with this name already exists", code="SUBJECT_NAME_EXISTS"
                )
        for field, value in data.items():
            setattr(subject, field, value)
        commit_or_conflict(self.db, "The subject conflicts with existing data", code="SUBJECT_CONFLICT")
        return subject

    def delete_subject(self, subject_id: uuid.UUID) -> None:
        subject = self.get_subject(subject_id)
        self.subjects.delete(subject)
        commit_or_conflict(self.db, "The subject is still referenced by other records", code="SUBJECT_IN_USE")
