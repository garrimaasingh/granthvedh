from __future__ import annotations

import uuid
from typing import TypeVar

from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.db.base import Base
from app.db.transactions import commit_or_conflict
from app.models.library import Floor, Library, Rack, Section, Shelf
from app.repositories.location_repository import LocationRepository
from app.schemas.library import (
    FloorCreate,
    FloorUpdate,
    LibraryCreate,
    LibraryUpdate,
    RackCreate,
    RackUpdate,
    SectionCreate,
    SectionUpdate,
    ShelfCreate,
    ShelfUpdate,
)

T = TypeVar("T", bound=Base)


class LocationService:
    """CRUD for the physical library hierarchy.

    Deletions cascade down the hierarchy at the database level, but a shelf
    (directly) or any ancestor (indirectly) that still holds book copies is
    protected by the RESTRICT foreign key and reported as a 409 conflict.
    """

    def __init__(self, db: Session) -> None:
        self.db = db
        self.locations = LocationRepository(db)

    def _get_or_404(self, model: type[T], entity_id: uuid.UUID, label: str) -> T:
        entity = self.locations.get(model, entity_id)
        if entity is None:
            raise NotFoundError(f"{label} '{entity_id}' was not found", code=f"{label.upper()}_NOT_FOUND")
        return entity

    def _commit(self, message: str, code: str) -> None:
        commit_or_conflict(self.db, message, code=code)

    @staticmethod
    def _apply(entity: Base, payload) -> None:
        for field, value in payload.model_dump(exclude_unset=True).items():
            setattr(entity, field, value)

    # ---- libraries -------------------------------------------------------
    def list_libraries(self) -> list[Library]:
        return self.locations.list_libraries()

    def get_library(self, library_id: uuid.UUID) -> Library:
        return self._get_or_404(Library, library_id, "Library")

    def create_library(self, payload: LibraryCreate) -> Library:
        library = Library(**payload.model_dump())
        self.locations.add(library)
        self._commit("A library with this code already exists", "LIBRARY_CODE_EXISTS")
        return library

    def update_library(self, library_id: uuid.UUID, payload: LibraryUpdate) -> Library:
        library = self.get_library(library_id)
        self._apply(library, payload)
        self._commit("A library with this code already exists", "LIBRARY_CODE_EXISTS")
        return library

    def delete_library(self, library_id: uuid.UUID) -> None:
        library = self.get_library(library_id)
        self.locations.delete(library)
        self._commit(
            "The library cannot be deleted while it still holds book copies",
            "LIBRARY_IN_USE",
        )

    # ---- floors ----------------------------------------------------------
    def list_floors(self, library_id: uuid.UUID) -> list[Floor]:
        self.get_library(library_id)
        return self.locations.list_floors(library_id)

    def get_floor(self, floor_id: uuid.UUID) -> Floor:
        return self._get_or_404(Floor, floor_id, "Floor")

    def create_floor(self, library_id: uuid.UUID, payload: FloorCreate) -> Floor:
        self.get_library(library_id)
        floor = Floor(library_id=library_id, **payload.model_dump())
        self.locations.add(floor)
        self._commit("This library already has a floor with that level", "FLOOR_LEVEL_EXISTS")
        return floor

    def update_floor(self, floor_id: uuid.UUID, payload: FloorUpdate) -> Floor:
        floor = self.get_floor(floor_id)
        self._apply(floor, payload)
        self._commit("This library already has a floor with that level", "FLOOR_LEVEL_EXISTS")
        return floor

    def delete_floor(self, floor_id: uuid.UUID) -> None:
        floor = self.get_floor(floor_id)
        self.locations.delete(floor)
        self._commit("The floor cannot be deleted while it still holds book copies", "FLOOR_IN_USE")

    # ---- sections --------------------------------------------------------
    def list_sections(self, floor_id: uuid.UUID) -> list[Section]:
        self.get_floor(floor_id)
        return self.locations.list_sections(floor_id)

    def get_section(self, section_id: uuid.UUID) -> Section:
        return self._get_or_404(Section, section_id, "Section")

    def create_section(self, floor_id: uuid.UUID, payload: SectionCreate) -> Section:
        self.get_floor(floor_id)
        section = Section(floor_id=floor_id, **payload.model_dump())
        self.locations.add(section)
        self._commit("This floor already has a section with that name", "SECTION_NAME_EXISTS")
        return section

    def update_section(self, section_id: uuid.UUID, payload: SectionUpdate) -> Section:
        section = self.get_section(section_id)
        self._apply(section, payload)
        self._commit("This floor already has a section with that name", "SECTION_NAME_EXISTS")
        return section

    def delete_section(self, section_id: uuid.UUID) -> None:
        section = self.get_section(section_id)
        self.locations.delete(section)
        self._commit("The section cannot be deleted while it still holds book copies", "SECTION_IN_USE")

    # ---- racks -----------------------------------------------------------
    def list_racks(self, section_id: uuid.UUID) -> list[Rack]:
        self.get_section(section_id)
        return self.locations.list_racks(section_id)

    def get_rack(self, rack_id: uuid.UUID) -> Rack:
        return self._get_or_404(Rack, rack_id, "Rack")

    def create_rack(self, section_id: uuid.UUID, payload: RackCreate) -> Rack:
        self.get_section(section_id)
        rack = Rack(section_id=section_id, **payload.model_dump())
        self.locations.add(rack)
        self._commit("This section already has a rack with that code", "RACK_CODE_EXISTS")
        return rack

    def update_rack(self, rack_id: uuid.UUID, payload: RackUpdate) -> Rack:
        rack = self.get_rack(rack_id)
        self._apply(rack, payload)
        self._commit("This section already has a rack with that code", "RACK_CODE_EXISTS")
        return rack

    def delete_rack(self, rack_id: uuid.UUID) -> None:
        rack = self.get_rack(rack_id)
        self.locations.delete(rack)
        self._commit("The rack cannot be deleted while it still holds book copies", "RACK_IN_USE")

    # ---- shelves ---------------------------------------------------------
    def list_shelves(self, rack_id: uuid.UUID) -> list[Shelf]:
        self.get_rack(rack_id)
        return self.locations.list_shelves(rack_id)

    def get_shelf(self, shelf_id: uuid.UUID) -> Shelf:
        return self._get_or_404(Shelf, shelf_id, "Shelf")

    def create_shelf(self, rack_id: uuid.UUID, payload: ShelfCreate) -> Shelf:
        self.get_rack(rack_id)
        shelf = Shelf(rack_id=rack_id, **payload.model_dump())
        self.locations.add(shelf)
        self._commit("This rack already has a shelf with that code", "SHELF_CODE_EXISTS")
        return shelf

    def update_shelf(self, shelf_id: uuid.UUID, payload: ShelfUpdate) -> Shelf:
        shelf = self.get_shelf(shelf_id)
        self._apply(shelf, payload)
        self._commit("This rack already has a shelf with that code", "SHELF_CODE_EXISTS")
        return shelf

    def delete_shelf(self, shelf_id: uuid.UUID) -> None:
        shelf = self.get_shelf(shelf_id)
        self.locations.delete(shelf)
        self._commit("The shelf cannot be deleted while it still holds book copies", "SHELF_IN_USE")
