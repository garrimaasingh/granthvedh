from typing import Any


class DomainError(Exception):
    """Base class for expected business errors that map to API responses."""

    status_code = 400
    code = "DOMAIN_ERROR"

    def __init__(self, message: str, *, code: str | None = None, details: Any = None) -> None:
        super().__init__(message)
        self.message = message
        if code is not None:
            self.code = code
        self.details = details


class NotFoundError(DomainError):
    status_code = 404
    code = "NOT_FOUND"


class ConflictError(DomainError):
    status_code = 409
    code = "CONFLICT"


class UnprocessableError(DomainError):
    status_code = 422
    code = "UNPROCESSABLE_ENTITY"
