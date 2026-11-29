"""Check the SQL the repositories build, without a database."""

from uuid import uuid4

from app.models.user import User
from app.repositories.communities import CommunityRepository
from app.repositories.users import UserRepository


class CapturingSession:
    """Stands in for AsyncSession: records the statement instead of running it."""

    async def scalars(self, stmt):
        self.stmt = stmt
        return []

    async def scalar(self, stmt):
        self.stmt = stmt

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
