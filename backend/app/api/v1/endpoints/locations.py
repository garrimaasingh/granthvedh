import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.schemas.library import (
    FloorRead,
    FloorUpdate,
    RackCreate,
    RackRead,
    RackUpdate,
    SectionCreate,
    SectionRead,
    SectionUpdate,
    ShelfCreate,
    ShelfRead,
    ShelfUpdate,
)
from app.services.location_service import LocationService

router = APIRouter()


# ---- floors ---------------------------------------------------------------
@router.get("/floors/{floor_id}", response_model=FloorRead)
def get_floor(floor_id: uuid.UUID, db: Session = Depends(get_db)):
    return LocationService(db).get_floor(floor_id)


@router.patch("/floors/{floor_id}", response_model=FloorRead)
def update_floor(floor_id: uuid.UUID, payload: FloorUpdate, db: Session = Depends(get_db)):
    return LocationService(db).update_floor(floor_id, payload)


@router.delete("/floors/{floor_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_floor(floor_id: uuid.UUID, db: Session = Depends(get_db)):
    LocationService(db).delete_floor(floor_id)


@router.get("/floors/{floor_id}/sections", response_model=list[SectionRead])
def list_sections(floor_id: uuid.UUID, db: Session = Depends(get_db)):
    return LocationService(db).list_sections(floor_id)


@router.post(
    "/floors/{floor_id}/sections",
    response_model=SectionRead,
    status_code=status.HTTP_201_CREATED,
)
def create_section(floor_id: uuid.UUID, payload: SectionCreate, db: Session = Depends(get_db)):
    return LocationService(db).create_section(floor_id, payload)


# ---- sections -------------------------------------------------------------
@router.get("/sections/{section_id}", response_model=SectionRead)
def get_section(section_id: uuid.UUID, db: Session = Depends(get_db)):
    return LocationService(db).get_section(section_id)


@router.patch("/sections/{section_id}", response_model=SectionRead)
def update_section(section_id: uuid.UUID, payload: SectionUpdate, db: Session = Depends(get_db)):
    return LocationService(db).update_section(section_id, payload)


@router.delete("/sections/{section_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_section(section_id: uuid.UUID, db: Session = Depends(get_db)):
    LocationService(db).delete_section(section_id)


@router.get("/sections/{section_id}/racks", response_model=list[RackRead])
def list_racks(section_id: uuid.UUID, db: Session = Depends(get_db)):
    return LocationService(db).list_racks(section_id)


@router.post(
    "/sections/{section_id}/racks", response_model=RackRead, status_code=status.HTTP_201_CREATED
)
def create_rack(section_id: uuid.UUID, payload: RackCreate, db: Session = Depends(get_db)):
    return LocationService(db).create_rack(section_id, payload)


# ---- racks ----------------------------------------------------------------
@router.get("/racks/{rack_id}", response_model=RackRead)
def get_rack(rack_id: uuid.UUID, db: Session = Depends(get_db)):
    return LocationService(db).get_rack(rack_id)


@router.patch("/racks/{rack_id}", response_model=RackRead)
def update_rack(rack_id: uuid.UUID, payload: RackUpdate, db: Session = Depends(get_db)):
    return LocationService(db).update_rack(rack_id, payload)


@router.delete("/racks/{rack_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_rack(rack_id: uuid.UUID, db: Session = Depends(get_db)):
    LocationService(db).delete_rack(rack_id)


@router.get("/racks/{rack_id}/shelves", response_model=list[ShelfRead])
def list_shelves(rack_id: uuid.UUID, db: Session = Depends(get_db)):
    return LocationService(db).list_shelves(rack_id)


@router.post(
    "/racks/{rack_id}/shelves", response_model=ShelfRead, status_code=status.HTTP_201_CREATED
)
def create_shelf(rack_id: uuid.UUID, payload: ShelfCreate, db: Session = Depends(get_db)):
    return LocationService(db).create_shelf(rack_id, payload)


# ---- shelves --------------------------------------------------------------
@router.get("/shelves/{shelf_id}", response_model=ShelfRead)
def get_shelf(shelf_id: uuid.UUID, db: Session = Depends(get_db)):
    return LocationService(db).get_shelf(shelf_id)


@router.patch("/shelves/{shelf_id}", response_model=ShelfRead)
def update_shelf(shelf_id: uuid.UUID, payload: ShelfUpdate, db: Session = Depends(get_db)):
    return LocationService(db).update_shelf(shelf_id, payload)


@router.delete("/shelves/{shelf_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_shelf(shelf_id: uuid.UUID, db: Session = Depends(get_db)):
    LocationService(db).delete_shelf(shelf_id)
