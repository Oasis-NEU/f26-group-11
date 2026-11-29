"""Check the SQL the repositories build, without a database."""

from app.repositories.communities import CommunityRepository


class CapturingSession:
    """Stands in for AsyncSession: records the statement instead of running it."""

    async def scalars(self, stmt):
        self.stmt = stmt
        return []

    async def scalar(self, stmt):
        self.stmt = stmt


async def test_list_all_orders_by_course_code():
    session = CapturingSession()
    await CommunityRepository(session).list_all()
    assert str(session.stmt).endswith("ORDER BY communities.course_code")


async def test_get_by_slug_filters_on_slug():
    session = CapturingSession()
    await CommunityRepository(session).get_by_slug("cs3200")
    assert str(session.stmt.whereclause) == "communities.slug = :slug_1"
    assert session.stmt.compile().params == {"slug_1": "cs3200"}
