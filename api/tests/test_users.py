"""Tests for GET and PATCH /api/v1/users/me, using a fake repository and a fake signed-in user."""

from uuid import UUID

import pytest

from app.auth import get_current_user_id
from app.deps import get_user_repo
from app.main import app
from app.models.user import User

ALICE = User(
    user_id=UUID("11111111-1111-1111-1111-111111111111"),
    email="alice@northeastern.edu",
    first_name="Alice",
    last_name="Ng",
    year="2027",
    major="Computer Science",
    minor="Math",
    display_name="alice",
    bio="Hi",
    avatar_url="https://example.com/a.png",
)
# What the DB trigger creates: only the id and email are set.
BOB = User(user_id=UUID("22222222-2222-2222-2222-222222222222"), email="bob@northeastern.edu")


class FakeUserRepository:
    """Serves users from a list instead of the database."""

    def __init__(self, users: list[User]) -> None:
        self.users = users

    async def get_by_id(self, user_id: UUID) -> User | None:
        return next((u for u in self.users if u.user_id == user_id), None)

    async def update(self, user: User, changes: dict[str, object]) -> User:
        # Returns a copy so tests never edit the shared ALICE/BOB objects.
        self.changes = changes
        columns = {c: getattr(user, c) for c in User.__table__.columns.keys()}
        return User(**(columns | changes))


@pytest.fixture
def use_users():
    """Seed the repo and optionally sign someone in: use_users(ALICE, signed_in_as=ALICE)."""

    def _use(*users: User, signed_in_as: User | None = None) -> FakeUserRepository:
        repo = FakeUserRepository(list(users))
        app.dependency_overrides[get_user_repo] = lambda: repo
        if signed_in_as is not None:
            app.dependency_overrides[get_current_user_id] = lambda: signed_in_as.user_id
        return repo  # lets PATCH tests read repo.changes

    return _use


async def test_get_me_returns_profile(client, use_users):
    use_users(ALICE, signed_in_as=ALICE)
    r = await client.get("/api/v1/users/me")
    assert r.status_code == 200
    assert r.json() == {
        "user_id": "11111111-1111-1111-1111-111111111111",
        "email": "alice@northeastern.edu",
        "first_name": "Alice",
        "last_name": "Ng",
        "year": "2027",
        "major": "Computer Science",
        "minor": "Math",
        "display_name": "alice",
        "bio": "Hi",
        "avatar_url": "https://example.com/a.png",
    }


async def test_get_me_new_profile_has_null_fields(client, use_users):
    use_users(BOB, signed_in_as=BOB)
    r = await client.get("/api/v1/users/me")
    assert r.status_code == 200
    body = r.json()
    assert body["email"] == "bob@northeastern.edu"
    assert body["first_name"] is None and body["bio"] is None


async def test_get_me_without_profile_returns_404(client, use_users):
    use_users(signed_in_as=ALICE)
    r = await client.get("/api/v1/users/me")
    assert r.status_code == 404
    assert r.json() == {"detail": "Profile not found"}


async def test_get_me_without_token_returns_401(client, use_users):
    use_users(ALICE)  # repo is faked, auth is real, and no header is sent
    r = await client.get("/api/v1/users/me")
    assert r.status_code == 401

async def test_update_me_changes_only_sent_fields(client, use_users):
    repo = use_users(ALICE, signed_in_as=ALICE)
    r = await client.patch("/api/v1/users/me", json={"major": "Data Science"})
    assert r.status_code == 200
    assert repo.changes == {"major": "Data Science"}  # unsent fields are not written
    body = r.json()
    assert body["major"] == "Data Science"
    assert body["first_name"] == "Alice"


async def test_update_me_empty_body_changes_nothing(client, use_users):
    repo = use_users(ALICE, signed_in_as=ALICE)
    r = await client.patch("/api/v1/users/me", json={})
    assert r.status_code == 200
    assert repo.changes == {}
    assert r.json()["major"] == "Computer Science"


async def test_update_me_null_clears_field(client, use_users):
    repo = use_users(ALICE, signed_in_as=ALICE)
    r = await client.patch("/api/v1/users/me", json={"bio": None})
    assert r.status_code == 200
    assert repo.changes == {"bio": None}  # explicit null is sent on, unlike a left-out field
    assert r.json()["bio"] is None


@pytest.mark.parametrize(
    "body",
    [
        {"email": "evil@northeastern.edu"},
        {"user_id": "22222222-2222-2222-2222-222222222222"},
        {"nickname": "al"},
    ],
    ids=["email", "user_id", "unknown-field"],
)
async def test_update_me_rejects_fields_users_cannot_change(client, use_users, body):
    repo = use_users(ALICE, signed_in_as=ALICE)
    r = await client.patch("/api/v1/users/me", json=body)
    assert r.status_code == 422
    assert not hasattr(repo, "changes")  # rejected before the repo is called


async def test_update_me_rejects_too_long_value(client, use_users):
    use_users(ALICE, signed_in_as=ALICE)
    r = await client.patch("/api/v1/users/me", json={"bio": "x" * 1001})
    assert r.status_code == 422


async def test_update_me_without_profile_returns_404(client, use_users):
    use_users(signed_in_as=ALICE)
    r = await client.patch("/api/v1/users/me", json={"bio": "Hi"})
    assert r.status_code == 404
    assert r.json() == {"detail": "Profile not found"}


async def test_update_me_without_token_returns_401(client, use_users):
    use_users(ALICE)
    r = await client.patch("/api/v1/users/me", json={"bio": "Hi"})
    assert r.status_code == 401
