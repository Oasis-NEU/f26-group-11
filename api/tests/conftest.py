"""Shared pytest fixtures."""

from collections.abc import AsyncIterator, Callable

import pytest
from httpx import ASGITransport, AsyncClient

from app.db import get_session
from app.main import app


@pytest.fixture
async def client() -> AsyncIterator[AsyncClient]:
    """HTTP client that calls the app in-process (no server, no network)."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        yield c
    app.dependency_overrides.clear()  # never leak overrides into the next test


@pytest.fixture
def override_session() -> Callable[[object], None]:
    """Replace the real DB session with a fake for one test: override_session(FakeSession())."""

    def _override(fake_session: object) -> None:
        async def _get_fake_session() -> AsyncIterator[object]:
            yield fake_session

        app.dependency_overrides[get_session] = _get_fake_session

    return _override
