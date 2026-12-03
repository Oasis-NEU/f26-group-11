"""DB queries for post votes."""

from uuid import UUID

from sqlalchemy import delete, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.post_vote import PostVote

# Cast a vote, or if the user already voted on this post, replace its value.
_UPSERT_VOTE = text("""
    INSERT INTO post_votes (user_id, post_id, value)
    VALUES (:user_id, :post_id, :value)
    ON CONFLICT (user_id, post_id) DO UPDATE SET value = EXCLUDED.value
""")


class VoteRepository:
    """Queries for public.post_votes."""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def set_vote(self, user_id: UUID, post_id: int, value: int) -> None:
        """Insert the user's vote, or change its value if one exists."""
        await self.session.execute(
            _UPSERT_VOTE, {"user_id": user_id, "post_id": post_id, "value": value}
        )

    async def remove(self, user_id: UUID, post_id: int) -> None:
        """Delete the user's vote on the post, if any."""
        await self.session.execute(
            delete(PostVote).where(PostVote.user_id == user_id, PostVote.post_id == post_id)
        )
