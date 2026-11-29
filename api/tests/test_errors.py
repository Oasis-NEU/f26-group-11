"""Tests for the IntegrityError handler."""

import json

import pytest
from fastapi import Request
from sqlalchemy.exc import IntegrityError

from app.errors import INTEGRITY_ERRORS, integrity_error_handler


class FakePgError(Exception):
    """Mimics the driver error SQLAlchemy wraps; the handler reads only .sqlstate."""

    def __init__(self, sqlstate: str | None) -> None:
        super().__init__('duplicate key violates unique constraint "communities_slug_key"')
        self.sqlstate = sqlstate


async def handle(sqlstate: str | None) -> tuple[int, str]:
    """Run the handler on a fake IntegrityError and return (status, detail)."""
    request = Request({"type": "http", "method": "POST", "path": "/test", "headers": []})
    response = await integrity_error_handler(
        request, IntegrityError("INSERT ...", {}, FakePgError(sqlstate))
    )
    return response.status_code, json.loads(response.body)["detail"]


@pytest.mark.parametrize("sqlstate", [*INTEGRITY_ERRORS, "23P01", None])
async def test_client_error_without_leaking_db_message(sqlstate):
    status, detail = await handle(sqlstate)
    assert status in (409, 422)
    assert "constraint" not in detail


async def test_unmapped_code_falls_back_to_409():
    assert await handle("23P01") == (409, "Request conflicts with existing data")
