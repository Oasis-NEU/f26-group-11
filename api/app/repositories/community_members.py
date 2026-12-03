"""DB queries for community memberships."""

from uuid import UUID

from sqlalchemy import delete, exists, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.community_members import CommunityMember


class CommunityMemberRepository:
    """Queries for public.community_members."""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def is_member(self, user_id: UUID, community_id: int) -> bool:
        """Return True if the user belongs to the community."""
        return await self.session.scalar(
            select(
                exists().where(
                    CommunityMember.user_id == user_id,
                    CommunityMember.community_id == community_id,
                )
            )
        )

    async def add(self, user_id: UUID, community_id: int) -> CommunityMember:
        """Insert a membership. Raises IntegrityError if the user is already a member."""
        member = CommunityMember(user_id=user_id, community_id=community_id)
        self.session.add(member)
        await self.session.flush()
        return member

    async def remove(self, user_id: UUID, community_id: int) -> bool:
        """Delete a membership. Return False if there was none."""
        result = await self.session.execute(
            delete(CommunityMember).where(
                CommunityMember.user_id == user_id,
                CommunityMember.community_id == community_id,
            )
        )
        return result.rowcount > 0
