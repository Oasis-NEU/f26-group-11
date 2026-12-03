"""DB queries for communities"""

from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.community import Community
from app.models.community_members import CommunityMember


class CommunityRepository:
    """read queries for public.communities"""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def list_all(self) -> list[Community]:
        """return every community, ordered by course code"""
        return list(await self.session.scalars(select(Community).order_by(Community.course_code)))

    async def get_by_slug(self, slug: str) -> Community | None:
        """return community w/ slug, else None"""
        return await self.session.scalar(select(Community).where(Community.slug == slug))

    async def list_for_user(self, user_id: UUID) -> list[Community]:
        """Return the communities the user has joined, ordered by course code."""
        stmt = (
            select(Community)
            .join(CommunityMember, CommunityMember.community_id == Community.community_id)
            .where(CommunityMember.user_id == user_id)
            .order_by(Community.course_code)
        )
        return list(await self.session.scalars(stmt))
