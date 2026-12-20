import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.schemas.academic import (
    BranchCreate,
    BranchRead,
    BranchUpdate,
    ProgramCreate,
    ProgramRead,
    ProgramUpdate,
    SemesterCreate,
    SemesterRead,
    SemesterUpdate,
    UniversityCreate,
    UniversityRead,
    UniversityUpdate,
)
from app.services.academic_service import AcademicService

router = APIRouter()


# ---- universities -----------------------------------------------------------
@router.get("/universities", response_model=list[UniversityRead])
def list_universities(db: Session = Depends(get_db)):
    return AcademicService(db).list_universities()


@router.post(
    "/universities", response_model=UniversityRead, status_code=status.HTTP_201_CREATED
)
def create_university(payload: UniversityCreate, db: Session = Depends(get_db)):
    return AcademicService(db).create_university(payload)


@router.get("/universities/{university_id}", response_model=UniversityRead)
def get_university(university_id: uuid.UUID, db: Session = Depends(get_db)):
    return AcademicService(db).get_university(university_id)


@router.patch("/universities/{university_id}", response_model=UniversityRead)
def update_university(
    university_id: uuid.UUID, payload: UniversityUpdate, db: Session = Depends(get_db)
):
    return AcademicService(db).update_university(university_id, payload)


@router.delete("/universities/{university_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_university(university_id: uuid.UUID, db: Session = Depends(get_db)):
    AcademicService(db).delete_university(university_id)


@router.get("/universities/{university_id}/programs", response_model=list[ProgramRead])
def list_programs(university_id: uuid.UUID, db: Session = Depends(get_db)):
    return AcademicService(db).list_programs(university_id)


@router.post(
    "/universities/{university_id}/programs",
    response_model=ProgramRead,
    status_code=status.HTTP_201_CREATED,
)
def create_program(
    university_id: uuid.UUID, payload: ProgramCreate, db: Session = Depends(get_db)
):
    return AcademicService(db).create_program(university_id, payload)


# ---- programs ---------------------------------------------------------------
@router.get("/programs/{program_id}", response_model=ProgramRead)
def get_program(program_id: uuid.UUID, db: Session = Depends(get_db)):
    return AcademicService(db).get_program(program_id)


@router.patch("/programs/{program_id}", response_model=ProgramRead)
def update_program(program_id: uuid.UUID, payload: ProgramUpdate, db: Session = Depends(get_db)):
    return AcademicService(db).update_program(program_id, payload)


@router.delete("/programs/{program_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_program(program_id: uuid.UUID, db: Session = Depends(get_db)):
    AcademicService(db).delete_program(program_id)


@router.get("/programs/{program_id}/branches", response_model=list[BranchRead])
def list_branches(program_id: uuid.UUID, db: Session = Depends(get_db)):
    return AcademicService(db).list_branches(program_id)


@router.post(
    "/programs/{program_id}/branches",
    response_model=BranchRead,
    status_code=status.HTTP_201_CREATED,
)
def create_branch(program_id: uuid.UUID, payload: BranchCreate, db: Session = Depends(get_db)):
    return AcademicService(db).create_branch(program_id, payload)


# ---- branches ---------------------------------------------------------------
@router.get("/branches/{branch_id}", response_model=BranchRead)
def get_branch(branch_id: uuid.UUID, db: Session = Depends(get_db)):
    return AcademicService(db).get_branch(branch_id)


@router.patch("/branches/{branch_id}", response_model=BranchRead)
def update_branch(branch_id: uuid.UUID, payload: BranchUpdate, db: Session = Depends(get_db)):
    return AcademicService(db).update_branch(branch_id, payload)


@router.delete("/branches/{branch_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_branch(branch_id: uuid.UUID, db: Session = Depends(get_db)):
    AcademicService(db).delete_branch(branch_id)


@router.get("/branches/{branch_id}/semesters", response_model=list[SemesterRead])
def list_semesters(branch_id: uuid.UUID, db: Session = Depends(get_db)):
    return AcademicService(db).list_semesters(branch_id)


@router.post(
    "/branches/{branch_id}/semesters",
    response_model=SemesterRead,
    status_code=status.HTTP_201_CREATED,
)
def create_semester(branch_id: uuid.UUID, payload: SemesterCreate, db: Session = Depends(get_db)):
    return AcademicService(db).create_semester(branch_id, payload)


# ---- semesters --------------------------------------------------------------
@router.get("/semesters/{semester_id}", response_model=SemesterRead)
def get_semester(semester_id: uuid.UUID, db: Session = Depends(get_db)):
    return AcademicService(db).get_semester(semester_id)


@router.patch("/semesters/{semester_id}", response_model=SemesterRead)
def update_semester(
    semester_id: uuid.UUID, payload: SemesterUpdate, db: Session = Depends(get_db)
):
    return AcademicService(db).update_semester(semester_id, payload)


@router.delete("/semesters/{semester_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_semester(semester_id: uuid.UUID, db: Session = Depends(get_db)):
    AcademicService(db).delete_semester(semester_id)
