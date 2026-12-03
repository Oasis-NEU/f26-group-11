"""Tests for get_session's commit/rollback behaviour."""

import pytest

from app import db


class FakeSession:
    """Stands in for an AsyncSession context manager and records commit/rollback calls."""

    def __init__(self) -> None:
        self.calls: list[str] = []

    async def __aenter__(self):
        return self

    async def __aexit__(self, *exc_info):
        pass

    async def commit(self):
        self.calls.append("commit")

    async def rollback(self):
        self.calls.append("rollback")


@pytest.fixture
def session(monkeypatch) -> FakeSession:
    fake = FakeSession()
    monkeypatch.setattr(db, "SessionLocal", lambda: fake)
    return fake


async def test_commits_when_request_succeeds(session):
    gen = db.get_session()
    assert await anext(gen) is session
    with pytest.raises(StopAsyncIteration):
        await anext(gen)  # FastAPI resumes the generator after the route returns
    assert session.calls == ["commit"]


async def test_rolls_back_and_reraises_when_request_fails(session):
    gen = db.get_session()
    await anext(gen)
    with pytest.raises(RuntimeError):
        await gen.athrow(RuntimeError("route failed"))  # FastAPI throws route errors into it
    assert session.calls == ["rollback"]
