"""Tests for /api/v1/communities, using an in-memory repository."""

from datetime import UTC, datetime

import pytest

from app.deps import get_community_repo
from app.main import app
from app.models.community import Community

CS3200 = Community(
    community_id=1,
    course_code="CS 3200",
    course_name="Introduction to Databases",
    slug="cs3200",
    description=None,
    created_at=datetime(2026, 11, 1, tzinfo=UTC),
)
CS2500 = Community(
    community_id=2,
    course_code="CS 2500",
    course_name="Fundamentals of Computer Science 1",
    slug="cs2500",
    description="Design recipes",
    created_at=datetime(2026, 11, 2, tzinfo=UTC),
)


class FakeCommunityRepository:
    """Serves communities from a list instead of the database."""

    def __init__(self, communities: list[Community]) -> None:
        self.communities = communities

    async def list_all(self) -> list[Community]:
        return self.communities

    async def get_by_slug(self, slug: str) -> Community | None:
        return next((c for c in self.communities if c.slug == slug), None)


@pytest.fixture
def use_communities():
    """Make the routes see only the given communities: use_communities(CS3200)."""

    def _use(*communities: Community) -> None:
        app.dependency_overrides[get_community_repo] = lambda: FakeCommunityRepository(
            list(communities)
        )

    return _use


async def test_list_communities(client, use_communities):
    use_communities(CS2500, CS3200)
    r = await client.get("/api/v1/communities")
    assert r.status_code == 200
    assert [c["slug"] for c in r.json()] == ["cs2500", "cs3200"]


async def test_list_communities_empty(client, use_communities):
    use_communities()
    r = await client.get("/api/v1/communities")
    assert r.json() == []


async def test_get_community_by_slug(client, use_communities):
    use_communities(CS3200)
    r = await client.get("/api/v1/communities/cs3200")
    assert r.status_code == 200
    assert r.json() == {
        "community_id": 1,
        "course_code": "CS 3200",
        "course_name": "Introduction to Databases",
        "slug": "cs3200",
        "description": None,
        "created_at": "2026-11-01T00:00:00Z",
    }


async def test_unknown_slug_returns_404(client, use_communities):
    use_communities(CS3200)
    r = await client.get("/api/v1/communities/cs9999")
    assert r.status_code == 404
    assert r.json() == {"detail": "Community not found"}
