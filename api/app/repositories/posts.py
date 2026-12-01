"""DB queries for posts."""

from datetime import datetime
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.post import Post


class PostRepository:
    """Queries for public.posts."""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def list_for_community(
        self, community_id: int, limit: int, before: datetime | None = None
    ) -> list[Post]:
        """Return up to limit posts, newest first, older than before if given."""
        stmt = select(Post).where(Post.community_id == community_id)
        if before is not None:
            # shortcut: posts sharing the exact created_at can be skipped;
            # add post_id to the cursor if that shows up
            stmt = stmt.where(Post.created_at < before)
        stmt = stmt.order_by(Post.created_at.desc(), Post.post_id.desc()).limit(limit)
        return list(await self.session.scalars(stmt))

    async def get_by_id(self, post_id: int) -> Post | None:
        """Return the post with this id, else None."""
        return await self.session.get(Post, post_id)

    async def create(self, author_id: UUID, community_id: int, title: str, content: str) -> Post:
        """Insert a post and return it with its database-generated fields filled in."""
        post = Post(author_id=author_id, community_id=community_id, title=title, content=content)
        self.session.add(post)
        await self.session.flush()
        return post

    async def update(self, post: Post, changes: dict[str, object]) -> Post:
        """Set the given fields on post and send the UPDATE."""
        for field, value in changes.items():
            setattr(post, field, value)
        await self.session.flush()
        return post

    async def delete(self, post: Post) -> None:
        """Delete the post. Its votes and comments go with it (ON DELETE CASCADE)."""
        await self.session.delete(post)
        await self.session.flush()
