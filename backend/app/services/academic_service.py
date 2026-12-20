from __future__ import annotations

import uuid
from typing import TypeVar

from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.db.base import Base
from app.db.transactions import commit_or_conflict
from app.models.academic import Branch, Program, Semester, University
from app.repositories.academic_repository import AcademicRepository
from app.schemas.academic import (
    BranchCreate,
    BranchUpdate,
    ProgramCreate,
    ProgramUpdate,
    SemesterCreate,
    SemesterUpdate,
    UniversityCreate,
    UniversityUpdate,
)

T = TypeVar("T", bound=Base)


class AcademicService:
    """CRUD for the university academic structure.

    Deleting a parent cascades to its children at the database level. Once
    syllabus documents reference semesters, their RESTRICT foreign keys will
    protect the structure from being deleted while in use.
    """

    def __init__(self, db: Session) -> None:
        self.db = db
        self.academic = AcademicRepository(db)

    def _get_or_404(self, model: type[T], entity_id: uuid.UUID, label: str) -> T:
        entity = self.academic.get(model, entity_id)
        if entity is None:
            raise NotFoundError(
                f"{label} '{entity_id}' was not found", code=f"{label.upper()}_NOT_FOUND"
            )
        return entity

    def _commit(self, message: str, code: str) -> None:
        commit_or_conflict(self.db, message, code=code)

    @staticmethod
    def _apply(entity: Base, payload) -> None:
        for field, value in payload.model_dump(exclude_unset=True).items():
            setattr(entity, field, value)

    # ---- universities ----------------------------------------------------
    def list_universities(self) -> list[University]:
        return self.academic.list_universities()

    def get_university(self, university_id: uuid.UUID) -> University:
        return self._get_or_404(University, university_id, "University")

    def create_university(self, payload: UniversityCreate) -> University:
        university = University(**payload.model_dump())
        self.academic.add(university)
        self._commit("A university with this code already exists", "UNIVERSITY_CODE_EXISTS")
        return university

    def update_university(self, university_id: uuid.UUID, payload: UniversityUpdate) -> University:
        university = self.get_university(university_id)
        self._apply(university, payload)
        self._commit("A university with this code already exists", "UNIVERSITY_CODE_EXISTS")
        return university

    def delete_university(self, university_id: uuid.UUID) -> None:
        university = self.get_university(university_id)
        self.academic.delete(university)
        self._commit(
            "The university cannot be deleted while it is still referenced",
            "UNIVERSITY_IN_USE",
        )

    # ---- programs --------------------------------------------------------
    def list_programs(self, university_id: uuid.UUID) -> list[Program]:
        self.get_university(university_id)
        return self.academic.list_programs(university_id)

    def get_program(self, program_id: uuid.UUID) -> Program:
        return self._get_or_404(Program, program_id, "Program")

    def create_program(self, university_id: uuid.UUID, payload: ProgramCreate) -> Program:
        self.get_university(university_id)
        program = Program(university_id=university_id, **payload.model_dump())
        self.academic.add(program)
        self._commit(
            "This university already has a program with that code", "PROGRAM_CODE_EXISTS"
        )
        return program

    def update_program(self, program_id: uuid.UUID, payload: ProgramUpdate) -> Program:
        program = self.get_program(program_id)
        self._apply(program, payload)
        self._commit(
            "This university already has a program with that code", "PROGRAM_CODE_EXISTS"
        )
        return program

    def delete_program(self, program_id: uuid.UUID) -> None:
        program = self.get_program(program_id)
        self.academic.delete(program)
        self._commit(
            "The program cannot be deleted while it is still referenced", "PROGRAM_IN_USE"
        )

    # ---- branches --------------------------------------------------------
    def list_branches(self, program_id: uuid.UUID) -> list[Branch]:
        self.get_program(program_id)
        return self.academic.list_branches(program_id)

    def get_branch(self, branch_id: uuid.UUID) -> Branch:
        return self._get_or_404(Branch, branch_id, "Branch")

    def create_branch(self, program_id: uuid.UUID, payload: BranchCreate) -> Branch:
        self.get_program(program_id)
        branch = Branch(program_id=program_id, **payload.model_dump())
        self.academic.add(branch)
        self._commit(
            "This program already has a branch with that code", "BRANCH_CODE_EXISTS"
        )
        return branch

    def update_branch(self, branch_id: uuid.UUID, payload: BranchUpdate) -> Branch:
        branch = self.get_branch(branch_id)
        self._apply(branch, payload)
        self._commit(
            "This program already has a branch with that code", "BRANCH_CODE_EXISTS"
        )
        return branch

    def delete_branch(self, branch_id: uuid.UUID) -> None:
        branch = self.get_branch(branch_id)
        self.academic.delete(branch)
        self._commit(
            "The branch cannot be deleted while it is still referenced", "BRANCH_IN_USE"
        )

    # ---- semesters -------------------------------------------------------
    def list_semesters(self, branch_id: uuid.UUID) -> list[Semester]:
        self.get_branch(branch_id)
        return self.academic.list_semesters(branch_id)

    def get_semester(self, semester_id: uuid.UUID) -> Semester:
        return self._get_or_404(Semester, semester_id, "Semester")

    def create_semester(self, branch_id: uuid.UUID, payload: SemesterCreate) -> Semester:
        self.get_branch(branch_id)
        semester = Semester(branch_id=branch_id, **payload.model_dump())
        self.academic.add(semester)
        self._commit(
            "This branch already has a semester with that number", "SEMESTER_NUMBER_EXISTS"
        )
        return semester

    def update_semester(self, semester_id: uuid.UUID, payload: SemesterUpdate) -> Semester:
        semester = self.get_semester(semester_id)
        self._apply(semester, payload)
        self._commit(
            "This branch already has a semester with that number", "SEMESTER_NUMBER_EXISTS"
        )
        return semester

    def delete_semester(self, semester_id: uuid.UUID) -> None:
        semester = self.get_semester(semester_id)
        self.academic.delete(semester)
        self._commit(
            "The semester cannot be deleted while it is still referenced", "SEMESTER_IN_USE"
        )
