import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.schemas.library import FloorCreate, FloorRead, LibraryCreate, LibraryRead, LibraryUpdate
from app.services.location_service import LocationService

router = APIRouter()


@router.get("", response_model=list[LibraryRead])
def list_libraries(db: Session = Depends(get_db)):
    return LocationService(db).list_libraries()


@router.post("", response_model=LibraryRead, status_code=status.HTTP_201_CREATED)
def create_library(payload: LibraryCreate, db: Session = Depends(get_db)):
    return LocationService(db).create_library(payload)


@router.get("/{library_id}", response_model=LibraryRead)
def get_library(library_id: uuid.UUID, db: Session = Depends(get_db)):
    return LocationService(db).get_library(library_id)


@router.patch("/{library_id}", response_model=LibraryRead)
def update_library(library_id: uuid.UUID, payload: LibraryUpdate, db: Session = Depends(get_db)):
    return LocationService(db).update_library(library_id, payload)


@router.delete("/{library_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_library(library_id: uuid.UUID, db: Session = Depends(get_db)):
    LocationService(db).delete_library(library_id)


@router.get("/{library_id}/floors", response_model=list[FloorRead])
def list_floors(library_id: uuid.UUID, db: Session = Depends(get_db)):
    return LocationService(db).list_floors(library_id)


@router.post(
    "/{library_id}/floors", response_model=FloorRead, status_code=status.HTTP_201_CREATED
)
def create_floor(library_id: uuid.UUID, payload: FloorCreate, db: Session = Depends(get_db)):
    return LocationService(db).create_floor(library_id, payload)
