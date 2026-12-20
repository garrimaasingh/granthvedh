from uuid import UUID

from pydantic import BaseModel, Field

from app.schemas.common import ORMModel


# ---- universities -----------------------------------------------------------
class UniversityCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    code: str = Field(min_length=1, max_length=20)


class UniversityUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    code: str | None = Field(default=None, min_length=1, max_length=20)


class UniversityRead(ORMModel):
    id: UUID
    name: str
    code: str


# ---- programs ---------------------------------------------------------------
class ProgramCreate(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    code: str = Field(min_length=1, max_length=20)


class ProgramUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=150)
    code: str | None = Field(default=None, min_length=1, max_length=20)


class ProgramRead(ORMModel):
    id: UUID
    university_id: UUID
    name: str
    code: str


# ---- branches ---------------------------------------------------------------
class BranchCreate(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    code: str = Field(min_length=1, max_length=20)


class BranchUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=150)
    code: str | None = Field(default=None, min_length=1, max_length=20)


class BranchRead(ORMModel):
    id: UUID
    program_id: UUID
    name: str
    code: str


# ---- semesters --------------------------------------------------------------
class SemesterCreate(BaseModel):
    number: int = Field(ge=1, le=12)
    name: str | None = Field(default=None, max_length=50)


class SemesterUpdate(BaseModel):
    number: int | None = Field(default=None, ge=1, le=12)
    name: str | None = Field(default=None, max_length=50)


class SemesterRead(ORMModel):
    id: UUID
    branch_id: UUID
    number: int
    name: str | None
