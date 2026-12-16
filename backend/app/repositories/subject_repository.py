from __future__ import annotations

import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.subject import Subject


class SubjectRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, subject_id: uuid.UUID) -> Subject | None:
        return self.db.get(Subject, subject_id)

    def get_by_name(self, name: str) -> Subject | None:
        return self.db.scalars(select(Subject).where(Subject.name == name)).first()

    def list(self) -> list[Subject]:
        return list(self.db.scalars(select(Subject).order_by(Subject.name)).all())

    def add(self, subject: Subject) -> Subject:
        self.db.add(subject)
        return subject

    def delete(self, subject: Subject) -> None:
        self.db.delete(subject)
