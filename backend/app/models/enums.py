import enum

from sqlalchemy import Enum as SAEnum


class BookCopyStatus(str, enum.Enum):
    AVAILABLE = "available"
    ISSUED = "issued"
    RESERVED = "reserved"
    PROCESSING = "processing"
    DAMAGED = "damaged"
    LOST = "lost"
    WITHDRAWN = "withdrawn"


# Stored as varchar + CHECK instead of a native PostgreSQL enum so that adding a
# status later is an ordinary data migration rather than an ALTER TYPE.
book_copy_status_type = SAEnum(
    BookCopyStatus,
    name="book_copy_status",
    native_enum=False,
    length=20,
    create_constraint=True,
    values_callable=lambda enum_class: [member.value for member in enum_class],
)
