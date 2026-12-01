"""DB queries for post votes."""

from uuid import UUID

from sqlalchemy import delete
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.post_vote import PostVote


class VoteRepository:
    """Queries for public.post_votes."""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def set_vote(self, user_id: UUID, post_id: int, value: int) -> None:
        """Insert the user's vote, or change its value if one exists."""
        stmt = insert(PostVote).values(user_id=user_id, post_id=post_id, value=value)
        await self.session.execute(
            stmt.on_conflict_do_update(
                index_elements=[PostVote.user_id, PostVote.post_id],
                set_={"value": stmt.excluded.value},
            )
        )

    async def remove(self, user_id: UUID, post_id: int) -> None:
        """Delete the user's vote on the post, if any."""
        await self.session.execute(
            delete(PostVote).where(PostVote.user_id == user_id, PostVote.post_id == post_id)
        )
