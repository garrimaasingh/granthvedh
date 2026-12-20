from __future__ import annotations

import uuid
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, ForeignKey, SmallInteger, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class University(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "universities"

    name: Mapped[str] = mapped_column(String(200), nullable=False)
    code: Mapped[str] = mapped_column(String(20), unique=True, nullable=False)

    programs: Mapped[list[Program]] = relationship(
        back_populates="university", cascade="all, delete-orphan", order_by="Program.name"
    )


class Program(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """A degree programme, e.g. B.Tech."""

    __tablename__ = "programs"
    __table_args__ = (
        UniqueConstraint("university_id", "code", name="uq_programs_university_code"),
    )

    university_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("universities.id", ondelete="CASCADE"), nullable=False
    )
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    code: Mapped[str] = mapped_column(String(20), nullable=False)

    university: Mapped[University] = relationship(back_populates="programs")
    branches: Mapped[list[Branch]] = relationship(
        back_populates="program", cascade="all, delete-orphan", order_by="Branch.name"
    )


class Branch(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """A branch/department inside a programme, e.g. Information Technology."""

    __tablename__ = "branches"
    __table_args__ = (UniqueConstraint("program_id", "code", name="uq_branches_program_code"),)

    program_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("programs.id", ondelete="CASCADE"), nullable=False
    )
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    code: Mapped[str] = mapped_column(String(20), nullable=False)

    program: Mapped[Program] = relationship(back_populates="branches")
    semesters: Mapped[list[Semester]] = relationship(
        back_populates="branch", cascade="all, delete-orphan", order_by="Semester.number"
    )


class Semester(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "semesters"
    __table_args__ = (
        UniqueConstraint("branch_id", "number", name="uq_semesters_branch_number"),
        CheckConstraint("number BETWEEN 1 AND 12", name="ck_semesters_number"),
    )

    branch_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("branches.id", ondelete="CASCADE"), nullable=False
    )
    number: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    name: Mapped[str | None] = mapped_column(String(50))

    branch: Mapped[Branch] = relationship(back_populates="semesters")
