from __future__ import annotations

import uuid
from typing import TypeVar

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.base import Base
from app.models.library import Floor, Library, Rack, Section, Shelf

T = TypeVar("T", bound=Base)


class LocationRepository:
    """Data access for the Library -> Floor -> Section -> Rack -> Shelf chain."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, model: type[T], entity_id: uuid.UUID) -> T | None:
        return self.db.get(model, entity_id)

    def add(self, entity: T) -> T:
        self.db.add(entity)
        return entity

    def delete(self, entity: T) -> None:
        self.db.delete(entity)

    def list_libraries(self) -> list[Library]:
        return list(self.db.scalars(select(Library).order_by(Library.name)).all())

    def list_floors(self, library_id: uuid.UUID) -> list[Floor]:
        stmt = select(Floor).where(Floor.library_id == library_id).order_by(Floor.level)
        return list(self.db.scalars(stmt).all())

    def list_sections(self, floor_id: uuid.UUID) -> list[Section]:
        stmt = select(Section).where(Section.floor_id == floor_id).order_by(Section.name)
        return list(self.db.scalars(stmt).all())

    def list_racks(self, section_id: uuid.UUID) -> list[Rack]:
        stmt = select(Rack).where(Rack.section_id == section_id).order_by(Rack.code)
        return list(self.db.scalars(stmt).all())

    def list_shelves(self, rack_id: uuid.UUID) -> list[Shelf]:
        stmt = select(Shelf).where(Shelf.rack_id == rack_id).order_by(Shelf.code)
        return list(self.db.scalars(stmt).all())
