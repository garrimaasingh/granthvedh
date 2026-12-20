from __future__ import annotations

import uuid
from typing import TypeVar

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.base import Base
from app.models.academic import Branch, Program, Semester, University

T = TypeVar("T", bound=Base)


class AcademicRepository:
    """Data access for University -> Program -> Branch -> Semester."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, model: type[T], entity_id: uuid.UUID) -> T | None:
        return self.db.get(model, entity_id)

    def add(self, entity: T) -> T:
        self.db.add(entity)
        return entity

    def delete(self, entity: T) -> None:
        self.db.delete(entity)

    def list_universities(self) -> list[University]:
        return list(self.db.scalars(select(University).order_by(University.name)).all())

    def list_programs(self, university_id: uuid.UUID) -> list[Program]:
        stmt = (
            select(Program).where(Program.university_id == university_id).order_by(Program.name)
        )
        return list(self.db.scalars(stmt).all())

    def list_branches(self, program_id: uuid.UUID) -> list[Branch]:
        stmt = select(Branch).where(Branch.program_id == program_id).order_by(Branch.name)
        return list(self.db.scalars(stmt).all())

    def list_semesters(self, branch_id: uuid.UUID) -> list[Semester]:
        stmt = select(Semester).where(Semester.branch_id == branch_id).order_by(Semester.number)
        return list(self.db.scalars(stmt).all())
