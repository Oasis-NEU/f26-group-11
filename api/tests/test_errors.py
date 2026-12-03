"""Tests for the IntegrityError handler."""

import json

import pytest
from fastapi import Request
from sqlalchemy.exc import IntegrityError

from app.errors import integrity_error_handler
from app.main import app

FALLBACK = (409, "Request conflicts with existing data")
# Written out by hand: looping over INTEGRITY_ERRORS would let a deleted entry delete its own test.
EXPECTED = {
    "23505": (409, "This item already exists"),
    "23503": (409, "A referenced item does not exist or is still in use"),
    "23502": (422, "A required field is missing"),
    "23514": (422, "A value is not allowed"),
    "23P01": FALLBACK,  # a code with no mapping
    None: FALLBACK,  # driver gave no code
}


class FakePgError(Exception):
    """Mimics the driver error SQLAlchemy wraps; the handler reads only .sqlstate."""

    def __init__(self, sqlstate: str | None) -> None:
        super().__init__('duplicate key violates unique constraint "communities_slug_key"')
        self.sqlstate = sqlstate


async def handle(sqlstate: str | None) -> tuple[int, dict]:
    """Run the handler on a fake IntegrityError and return (status, body)."""
    request = Request({"type": "http", "method": "POST", "path": "/test", "headers": []})
    response = await integrity_error_handler(
        request, IntegrityError("INSERT ...", {}, FakePgError(sqlstate))
    )
    return response.status_code, json.loads(response.body)


@pytest.mark.parametrize(("sqlstate", "expected"), EXPECTED.items(), ids=str)
async def test_maps_sqlstate_without_leaking_db_message(sqlstate, expected):
    status, detail = expected
    # Exact body match also proves the raw database message is not sent to the client.
    assert await handle(sqlstate) == (status, {"detail": detail})


def test_handler_is_registered():
    assert app.exception_handlers[IntegrityError] is integrity_error_handler
