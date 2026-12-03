"""DB queries for comments."""

from typing import Any
from uuid import UUID

from sqlalchemy import Result, Row, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.comment import Comment

# Shared SELECT: each comment's columns plus author_name (display name, else first + last).
_COMMENTS_WITH_AUTHOR = """
    SELECT c.comment_id, c.post_id, c.parent_comment_id, c.author_id,
           COALESCE(u.display_name, NULLIF(concat_ws(' ', u.first_name, u.last_name), ''))
               AS author_name,
           c.content, c.created_at, c.updated_at
    FROM comments c
    JOIN users u ON u.user_id = c.author_id
"""

# Every comment on one post, oldest first. The client builds the thread from parent_comment_id.
# shortcut: no paging; add a limit and cursor if a post's comments get into the thousands
_POST_COMMENTS = text(
    _COMMENTS_WITH_AUTHOR + "WHERE c.post_id = :post_id ORDER BY c.created_at, c.comment_id"
)

# One comment by id, with its author_name.
_COMMENT_BY_ID = text(_COMMENTS_WITH_AUTHOR + "WHERE c.comment_id = :comment_id")


class CommentRepository:
    """Queries for public.comments."""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def list_for_post(self, post_id: int) -> list[Row[Any]]:
        """Return every comment on the post, oldest first, with author names."""
        result = await self.session.execute(_POST_COMMENTS, {"post_id": post_id})
        return list(result.all())

    async def get_by_id(self, comment_id: int) -> Comment | None:
        """Return the comment with this id, else None. For ownership checks."""
        return await self.session.get(Comment, comment_id)

    async def create(
        self, post_id: int, author_id: UUID, content: str, parent_comment_id: int | None
    ) -> Row[Any]:
        """Insert a comment and return it with its author_name.

        Raises IntegrityError if parent_comment_id isn't a comment on the same post.
        """
        comment = Comment(
            post_id=post_id,
            author_id=author_id,
            content=content,
            parent_comment_id=parent_comment_id,
        )
        self.session.add(comment)
        await self.session.flush()
        return (await self._fetch(comment.comment_id)).one()

    async def update(self, comment: Comment, content: str) -> Row[Any]:
        """Change the comment's text and return it with its author_name."""
        comment.content = content
        await self.session.flush()
        return (await self._fetch(comment.comment_id)).one()

    async def delete(self, comment: Comment) -> None:
        """Delete the comment. Its replies go with it (ON DELETE CASCADE)."""
        await self.session.delete(comment)
        await self.session.flush()

    async def _fetch(self, comment_id: int) -> Result[Any]:
        return await self.session.execute(_COMMENT_BY_ID, {"comment_id": comment_id})
