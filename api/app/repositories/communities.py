"""DB queries for communities"""

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.community import Community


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
