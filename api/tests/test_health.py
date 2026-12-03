"""Tests for /api/v1/health and /api/v1/health/db."""

import os

import pytest
from sqlalchemy.exc import OperationalError


class FakeSession:
    """Stands in for AsyncSession: execute() succeeds, or raises the given error."""

    def __init__(self, error: Exception | None = None) -> None:
        self.error = error

    async def execute(self, *args, **kwargs):
        if self.error is not None:
            raise self.error


async def test_health_returns_ok(client):
    r = await client.get("/api/v1/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}


async def test_health_db_ok(client, override_session):
    override_session(FakeSession())
    r = await client.get("/api/v1/health/db")
    assert r.status_code == 200
    assert r.json() == {"status": "ok", "database": "ok"}


@pytest.mark.parametrize(
    "error",
    [
        OSError("Network is unreachable"),
        TimeoutError(),
        OperationalError("SELECT 1", {}, Exception("connection refused")),
    ],
    ids=["network", "timeout", "sqlalchemy"],
)
async def test_health_db_unavailable_returns_503(client, override_session, error):
    override_session(FakeSession(error))
    r = await client.get("/api/v1/health/db")
    assert r.status_code == 503
    assert r.json() == {"detail": "Database unavailable"}


@pytest.mark.integration
@pytest.mark.skipif(os.getenv("RUN_DB_TESTS") != "1", reason="set RUN_DB_TESTS=1 to hit the real DB")
async def test_health_db_real_database(client):
    from app.db import engine

    try:
        r = await client.get("/api/v1/health/db")
        assert r.status_code == 200
    finally:
        await engine.dispose()