from __future__ import annotations

import uuid
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, ForeignKey, SmallInteger, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.book_copy import BookCopy


class Library(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "libraries"

    name: Mapped[str] = mapped_column(String(150), nullable=False)
    code: Mapped[str | None] = mapped_column(String(20), unique=True)
    address: Mapped[str | None] = mapped_column(Text)

    floors: Mapped[list[Floor]] = relationship(
        back_populates="library", cascade="all, delete-orphan", order_by="Floor.level"
    )


class Floor(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "floors"
    __table_args__ = (UniqueConstraint("library_id", "level", name="uq_floors_library_level"),)

    library_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("libraries.id", ondelete="CASCADE"), nullable=False
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    level: Mapped[int] = mapped_column(SmallInteger, nullable=False)

    library: Mapped[Library] = relationship(back_populates="floors")
    sections: Mapped[list[Section]] = relationship(
        back_populates="floor", cascade="all, delete-orphan", order_by="Section.name"
    )


class Section(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "sections"
    __table_args__ = (UniqueConstraint("floor_id", "name", name="uq_sections_floor_name"),)

    floor_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("floors.id", ondelete="CASCADE"), nullable=False
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    code: Mapped[str | None] = mapped_column(String(20))

    floor: Mapped[Floor] = relationship(back_populates="sections")
    racks: Mapped[list[Rack]] = relationship(
        back_populates="section", cascade="all, delete-orphan", order_by="Rack.code"
    )


class Rack(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "racks"
    __table_args__ = (UniqueConstraint("section_id", "code", name="uq_racks_section_code"),)

    section_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("sections.id", ondelete="CASCADE"), nullable=False
    )
    code: Mapped[str] = mapped_column(String(20), nullable=False)
    description: Mapped[str | None] = mapped_column(Text)

    section: Mapped[Section] = relationship(back_populates="racks")
    shelves: Mapped[list[Shelf]] = relationship(
        back_populates="rack", cascade="all, delete-orphan", order_by="Shelf.code"
    )


class Shelf(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "shelves"
    __table_args__ = (
        UniqueConstraint("rack_id", "code", name="uq_shelves_rack_code"),
        CheckConstraint("capacity IS NULL OR capacity > 0", name="ck_shelves_capacity"),
    )

    rack_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("racks.id", ondelete="CASCADE"), nullable=False
    )
    code: Mapped[str] = mapped_column(String(20), nullable=False)
    capacity: Mapped[int | None] = mapped_column(SmallInteger)

    rack: Mapped[Rack] = relationship(back_populates="shelves")
    # The DB restricts deleting a shelf that still holds copies; the ORM must
    # not try to detach those copies by setting shelf_id to NULL.
    copies: Mapped[list[BookCopy]] = relationship(back_populates="shelf", passive_deletes="all")
