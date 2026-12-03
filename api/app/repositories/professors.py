"""DB queries for professors."""

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.community_prof import CommunityProf
from app.models.professor import Professor


class ProfessorRepository:
    """Read queries for public.professors."""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def list_for_community(self, community_id: int) -> list[Professor]:
        """Return the professors who teach the community's course, ordered by name."""
        stmt = (
            select(Professor)
            .join(CommunityProf, CommunityProf.prof_id == Professor.prof_id)
            .where(CommunityProf.community_id == community_id)
            .order_by(Professor.last_name.nulls_last(), Professor.first_name.nulls_last())
        )
        return list(await self.session.scalars(stmt))
