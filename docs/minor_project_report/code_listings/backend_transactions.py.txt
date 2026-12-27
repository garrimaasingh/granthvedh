from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError


def commit_or_conflict(db: Session, message: str, *, code: str = "DATA_CONFLICT") -> None:
    """Commit the current transaction, translating database constraints into a 409.

    IntegrityError can mean a duplicate value or a restricted delete; both are
    conflicts from the client's point of view. The SQL details are never exposed.
    """
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise ConflictError(message, code=code) from exc
