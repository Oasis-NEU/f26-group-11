"""Tests for joining and leaving communities, using fake repositories."""

from datetime import UTC, datetime
from uuid import UUID

import pytest
from sqlalchemy.exc import IntegrityError

from app.auth import get_current_user_id
from app.deps import get_community_repo, get_member_repo
from app.main import app
from app.models.community import Community

ME = UUID("11111111-1111-1111-1111-111111111111")
SOMEONE_ELSE = UUID("22222222-2222-2222-2222-222222222222")
CS3200 = Community(
    community_id=1,
    course_code="CS 3200",
    course_name="Introduction to Databases",
    slug="cs3200",
    description=None,
    created_at=datetime(2026, 11, 1, tzinfo=UTC),
)
URL = "/api/v1/communities/cs3200/members/me"


class FakeCommunityRepository:
    """Knows only CS3200."""

    async def get_by_slug(self, slug: str) -> Community | None:
        return CS3200 if slug == CS3200.slug else None


class UniqueViolation(Exception):
    """Mimics the driver error for a duplicate key; the 409 handler reads only .sqlstate."""

    sqlstate = "23505"


class FakeMemberRepository:
    """Stores memberships as (user_id, community_id) pairs in a shared set."""

    def __init__(self, memberships: set[tuple[UUID, int]]) -> None:
        self.memberships = memberships

    async def add(self, user_id: UUID, community_id: int) -> None:
        if (user_id, community_id) in self.memberships:
            # What the UNIQUE (user_id, community_id) constraint does in Postgres.
            raise IntegrityError("INSERT ...", {}, UniqueViolation())
        self.memberships.add((user_id, community_id))

    async def remove(self, user_id: UUID, community_id: int) -> bool:
        if (user_id, community_id) not in self.memberships:
            return False
        self.memberships.remove((user_id, community_id))
        return True


@pytest.fixture
def memberships():
    """Fake both repos and sign in as ME: memberships(pairs...) returns the live set."""

    def _use(*pairs: tuple[UUID, int], signed_in: bool = True) -> set[tuple[UUID, int]]:
        store = set(pairs)
        app.dependency_overrides[get_community_repo] = FakeCommunityRepository
        app.dependency_overrides[get_member_repo] = lambda: FakeMemberRepository(store)
        if signed_in:
            app.dependency_overrides[get_current_user_id] = lambda: ME
        return store

    return _use


async def test_join_adds_signed_in_user(client, memberships):
    store = memberships()
    r = await client.post(URL)
    assert r.status_code == 204
    assert store == {(ME, 1)}


async def test_join_twice_returns_409(client, memberships):
    store = memberships((ME, 1))
    r = await client.post(URL)
    assert r.status_code == 409
    assert r.json() == {"detail": "This item already exists"}
    assert store == {(ME, 1)}


async def test_leave_removes_signed_in_user(client, memberships):
    store = memberships((ME, 1), (SOMEONE_ELSE, 1))
    r = await client.delete(URL)
    assert r.status_code == 204
    assert store == {(SOMEONE_ELSE, 1)}  # other members stay


async def test_leave_when_not_member_returns_404(client, memberships):
    store = memberships((SOMEONE_ELSE, 1))  # someone else's membership must not count as mine
    r = await client.delete(URL)
    assert r.status_code == 404
    assert r.json() == {"detail": "Not a member of this community"}
    assert store == {(SOMEONE_ELSE, 1)}


@pytest.mark.parametrize("method", ["POST", "DELETE"])
async def test_unknown_community_returns_404(client, memberships, method):
    store = memberships()
    r = await client.request(method, "/api/v1/communities/cs9999/members/me")
    assert r.status_code == 404
    assert r.json() == {"detail": "Community not found"}
    assert store == set()


@pytest.mark.parametrize("method", ["POST", "DELETE"])
async def test_without_token_returns_401(client, memberships, method):
    store = memberships(signed_in=False)
    r = await client.request(method, URL)
    assert r.status_code == 401
    assert store == set()
