import uuid

from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    File,
    Form,
    Query,
    UploadFile,
    status,
)
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.exceptions import NotFoundError, UnprocessableError
from app.models.syllabus import SyllabusDocumentStatus, SyllabusSectionStatus
from app.schemas.syllabus import (
    SyllabusDocumentRead,
    SyllabusProcessResponse,
    SyllabusSectionRead,
    SyllabusSectionUpdate,
    SyllabusTopicCreate,
    SyllabusTopicRead,
    SyllabusTopicUpdate,
    SyllabusUnitCreate,
    SyllabusUnitRead,
    SyllabusUnitUpdate,
)
from app.services.syllabus_service import SyllabusService
from app.workers.syllabus_worker import run_extraction_job

router = APIRouter()
structure_router = APIRouter()


@router.post("", response_model=SyllabusDocumentRead, status_code=status.HTTP_201_CREATED)
async def upload_syllabus_document(
    file: UploadFile = File(...),
    semester_id: uuid.UUID = Form(...),
    title: str = Form(..., min_length=1, max_length=200),
    db: Session = Depends(get_db),
):
    return await SyllabusService(db).create_document(
        file=file, semester_id=semester_id, title=title
    )


@router.get("", response_model=list[SyllabusDocumentRead])
def list_syllabus_documents(
    semester_id: uuid.UUID | None = None,
    document_status: SyllabusDocumentStatus | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
):
    return SyllabusService(db).list_documents(
        semester_id=semester_id, status=document_status
    )


@router.get("/{document_id}", response_model=SyllabusDocumentRead)
def get_syllabus_document(document_id: uuid.UUID, db: Session = Depends(get_db)):
    return SyllabusService(db).get_document(document_id)


@router.get("/{document_id}/file")
def download_syllabus_document(document_id: uuid.UUID, db: Session = Depends(get_db)):
    service = SyllabusService(db)
    document = service.get_document(document_id)
    path = service.file_path(document)
    if not path.exists():
        raise NotFoundError(
            "The stored PDF for this document is missing", code="SYLLABUS_FILE_MISSING"
        )
    return FileResponse(path, media_type="application/pdf", filename=document.original_filename)


@router.post(
    "/{document_id}/process",
    response_model=SyllabusProcessResponse,
    status_code=status.HTTP_202_ACCEPTED,
)
def process_syllabus_document(
    document_id: uuid.UUID,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    document = SyllabusService(db).get_document(document_id)
    if document.status is SyllabusDocumentStatus.PROCESSING:
        raise UnprocessableError(
            "The document is already being processed", code="SYLLABUS_ALREADY_PROCESSING"
        )
    background_tasks.add_task(run_extraction_job, document.id)
    return {"document_id": document.id, "queued": True}


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_syllabus_document(document_id: uuid.UUID, db: Session = Depends(get_db)):
    SyllabusService(db).delete_document(document_id)


@router.post("/{document_id}/parse", response_model=list[SyllabusSectionRead])
def parse_syllabus_document(document_id: uuid.UUID, db: Session = Depends(get_db)):
    return SyllabusService(db).parse_document(document_id)


@router.get("/{document_id}/sections", response_model=list[SyllabusSectionRead])
def list_syllabus_sections(document_id: uuid.UUID, db: Session = Depends(get_db)):
    return SyllabusService(db).list_sections(document_id)


# ---- sections, units and topics (review workflow) ---------------------------
@structure_router.get("/syllabus-sections", response_model=list[SyllabusSectionRead])
def list_all_syllabus_sections(
    subject_id: uuid.UUID | None = None,
    semester_id: uuid.UUID | None = None,
    section_status: SyllabusSectionStatus | None = Query(
        default=SyllabusSectionStatus.VERIFIED, alias="status"
    ),
    db: Session = Depends(get_db),
):
    return SyllabusService(db).list_all_sections(
        subject_id=subject_id, semester_id=semester_id, status=section_status
    )


@structure_router.patch("/syllabus-sections/{section_id}", response_model=SyllabusSectionRead)
def update_syllabus_section(
    section_id: uuid.UUID, payload: SyllabusSectionUpdate, db: Session = Depends(get_db)
):
    return SyllabusService(db).update_section(section_id, payload)


@structure_router.delete(
    "/syllabus-sections/{section_id}", status_code=status.HTTP_204_NO_CONTENT
)
def delete_syllabus_section(section_id: uuid.UUID, db: Session = Depends(get_db)):
    SyllabusService(db).delete_section(section_id)


@structure_router.post(
    "/syllabus-sections/{section_id}/verify", response_model=SyllabusSectionRead
)
def verify_syllabus_section(section_id: uuid.UUID, db: Session = Depends(get_db)):
    return SyllabusService(db).verify_section(section_id)


@structure_router.post(
    "/syllabus-sections/{section_id}/units",
    response_model=SyllabusUnitRead,
    status_code=status.HTTP_201_CREATED,
)
def create_syllabus_unit(
    section_id: uuid.UUID, payload: SyllabusUnitCreate, db: Session = Depends(get_db)
):
    return SyllabusService(db).add_unit(section_id, payload)


@structure_router.patch("/syllabus-units/{unit_id}", response_model=SyllabusUnitRead)
def update_syllabus_unit(
    unit_id: uuid.UUID, payload: SyllabusUnitUpdate, db: Session = Depends(get_db)
):
    return SyllabusService(db).update_unit(unit_id, payload)


@structure_router.delete("/syllabus-units/{unit_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_syllabus_unit(unit_id: uuid.UUID, db: Session = Depends(get_db)):
    SyllabusService(db).delete_unit(unit_id)


@structure_router.post(
    "/syllabus-units/{unit_id}/topics",
    response_model=SyllabusTopicRead,
    status_code=status.HTTP_201_CREATED,
)
def create_syllabus_topic(
    unit_id: uuid.UUID, payload: SyllabusTopicCreate, db: Session = Depends(get_db)
):
    return SyllabusService(db).add_topic(unit_id, payload)


@structure_router.patch("/syllabus-topics/{topic_id}", response_model=SyllabusTopicRead)
def update_syllabus_topic(
    topic_id: uuid.UUID, payload: SyllabusTopicUpdate, db: Session = Depends(get_db)
):
    return SyllabusService(db).update_topic(topic_id, payload)


@structure_router.delete("/syllabus-topics/{topic_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_syllabus_topic(topic_id: uuid.UUID, db: Session = Depends(get_db)):
    SyllabusService(db).delete_topic(topic_id)
