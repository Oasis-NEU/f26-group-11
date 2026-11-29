"""Check the SQL the repositories build, without a database."""

from types import SimpleNamespace
from uuid import uuid4

from app.models.user import User
from app.repositories.communities import CommunityRepository
from app.repositories.community_members import CommunityMemberRepository
from app.repositories.users import UserRepository


class CapturingSession:
    """Stands in for AsyncSession: records the statement instead of running it."""

    rowcount = 1  # rows a DELETE/UPDATE reports; set to 0 to mimic "nothing matched"

    async def scalars(self, stmt):
        self.stmt = stmt
        return []

    async def scalar(self, stmt):
        self.stmt = stmt

    async def execute(self, stmt):
        self.stmt = stmt
        return SimpleNamespace(rowcount=self.rowcount)

    async def flush(self):
        self.flushed = True


async def test_list_all_orders_by_course_code():
    session = CapturingSession()
    await CommunityRepository(session).list_all()
    assert str(session.stmt).endswith("ORDER BY communities.course_code")


async def test_get_by_slug_filters_on_slug():
    session = CapturingSession()
    await CommunityRepository(session).get_by_slug("cs3200")
    assert str(session.stmt.whereclause) == "communities.slug = :slug_1"
    assert session.stmt.compile().params == {"slug_1": "cs3200"}


async def test_update_sets_fields_and_flushes():
    session = CapturingSession()
    user = User(user_id=uuid4(), email="a@northeastern.edu", bio="old", major="CS")
    result = await UserRepository(session).update(user, {"bio": "new"})
    assert result is user
    assert (user.bio, user.major) == ("new", "CS")  # fields not in changes are untouched
    assert session.flushed


async def test_is_member_filters_on_user_and_community():
    session = CapturingSession()
    user_id = uuid4()
    await CommunityMemberRepository(session).is_member(user_id, 7)
    # Both filters matter: dropping user_id would let anyone post once one member exists.
    assert session.stmt.compile().params == {"user_id_1": user_id, "community_id_1": 7}


async def test_remove_deletes_only_this_users_membership():
    session = CapturingSession()
    user_id = uuid4()
    assert await CommunityMemberRepository(session).remove(user_id, 7) is True
    assert str(session.stmt).startswith("DELETE FROM community_members")
    # Dropping user_id here would delete every membership in the community.
    assert session.stmt.compile().params == {"user_id_1": user_id, "community_id_1": 7}


async def test_remove_returns_false_when_nothing_deleted():
    session = CapturingSession()
    session.rowcount = 0
    assert await CommunityMemberRepository(session).remove(uuid4(), 7) is False
