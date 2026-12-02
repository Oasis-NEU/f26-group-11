"""DB queries for posts."""

from datetime import datetime
from typing import Any
from uuid import UUID

from sqlalchemy import Result, Row, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.post import Post

# Shared SELECT: each post's columns, plus score (sum of votes, 0 if none), author_name
# (display name, else first + last), and my_vote (the viewer's vote, NULL if none).
_POSTS_WITH_STATS = """
    SELECT p.post_id, p.author_id, p.community_id, p.title, p.content,
           p.created_at, p.updated_at,
           COALESCE((SELECT SUM(v.value) FROM post_votes v WHERE v.post_id = p.post_id), 0)
               AS score,
           (SELECT COALESCE(u.display_name, NULLIF(concat_ws(' ', u.first_name, u.last_name), ''))
              FROM users u WHERE u.user_id = p.author_id) AS author_name,
           (SELECT v.value FROM post_votes v
             WHERE v.post_id = p.post_id AND v.user_id = :viewer_id) AS my_vote
    FROM posts p
"""

# Feed: one community's posts, newest first, older than :before when given, at most :limit.
# shortcut: posts sharing the exact created_at can be skipped at a page boundary;
# compare (p.created_at, p.post_id) against a two-part cursor if that shows up
_FEED = text(
    _POSTS_WITH_STATS
    + """
    WHERE p.community_id = :community_id
      AND (CAST(:before AS timestamptz) IS NULL OR p.created_at < :before)
    ORDER BY p.created_at DESC, p.post_id DESC
    LIMIT :limit
"""
)

# One post by id, with the same stats.
_POST_BY_ID = text(_POSTS_WITH_STATS + "WHERE p.post_id = :post_id")


class PostRepository:
    """Queries for public.posts."""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def list_for_community(
        self, community_id: int, viewer_id: UUID, limit: int, before: datetime | None = None
    ) -> list[Row[Any]]:
        """Return up to limit posts with stats, newest first, older than before if given."""
        result = await self.session.execute(
            _FEED,
            {
                "viewer_id": viewer_id,
                "community_id": community_id,
                "before": before,
                "limit": limit,
            },
        )
        return list(result.all())

    async def get_with_stats(self, post_id: int, viewer_id: UUID) -> Row[Any] | None:
        """Return one post with stats, else None."""
        return (await self._fetch_with_stats(post_id, viewer_id)).one_or_none()

    async def get_by_id(self, post_id: int) -> Post | None:
        """Return the post with this id, else None. For ownership checks; has no stats."""
        return await self.session.get(Post, post_id)

    async def create(
        self, author_id: UUID, community_id: int, title: str, content: str
    ) -> Row[Any]:
        """Insert a post and return it with stats."""
        post = Post(author_id=author_id, community_id=community_id, title=title, content=content)
        self.session.add(post)
        await self.session.flush()
        return (await self._fetch_with_stats(post.post_id, author_id)).one()

    async def update(self, post: Post, changes: dict[str, object]) -> Row[Any]:
        """Set the given fields on post, send the UPDATE, and return the post with stats."""
        for field, value in changes.items():
            setattr(post, field, value)
        await self.session.flush()
        return (await self._fetch_with_stats(post.post_id, post.author_id)).one()

    async def delete(self, post: Post) -> None:
        """Delete the post. Its votes and comments go with it (ON DELETE CASCADE)."""
        await self.session.delete(post)
        await self.session.flush()

    async def _fetch_with_stats(self, post_id: int, viewer_id: UUID) -> Result[Any]:
        return await self.session.execute(_POST_BY_ID, {"post_id": post_id, "viewer_id": viewer_id})
