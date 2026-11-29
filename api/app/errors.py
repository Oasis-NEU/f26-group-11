"""Turn database constraint violations into 409/422 responses instead of 500s."""

import logging

from fastapi import Request
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError

logger = logging.getLogger(__name__)

# Postgres SQLSTATE code -> (HTTP status, message safe to show the client).
# Codes: https://www.postgresql.org/docs/current/errcodes-appendix.html
INTEGRITY_ERRORS: dict[str, tuple[int, str]] = {
    # TODO(human): map unique (23505), foreign key (23503), not null (23502), check (23514)
    "23505": (409, "This item already exists"),
    "23503": (409, "A referenced item does not exist or is still in use"),
    "23502": (422, "A required field is missing"),
    "23514": (422, "A value is not allowed"),
}


async def integrity_error_handler(request: Request, exc: IntegrityError) -> JSONResponse:
    """Map a constraint violation to a safe client response and log the raw database message."""
    sqlstate = getattr(exc.orig, "sqlstate", None)
    status_code, detail = INTEGRITY_ERRORS.get(
        sqlstate, (409, "Request conflicts with existing data")
    )
    logger.info(
        "IntegrityError %s on %s %s: %s", sqlstate, request.method, request.url.path, exc.orig
    )
    return JSONResponse(status_code=status_code, content={"detail": detail})
