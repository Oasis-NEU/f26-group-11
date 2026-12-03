"""API request and response models for comments."""

from datetime import datetime
from typing import Annotated
from uuid import UUID

from pydantic import BaseModel, ConfigDict, StringConstraints

Body = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1_000)]


class CommentRead(BaseModel):
    """A comment as the API returns it. Build the thread from parent_comment_id."""

    model_config = ConfigDict(from_attributes=True)

    comment_id: int
    post_id: int
    parent_comment_id: int | None
    author_id: UUID
    author_name: str | None
    content: str
    created_at: datetime
    updated_at: datetime


class CommentCreate(BaseModel):
    """Body for a new comment. Leave parent_comment_id out for a top-level comment."""

    model_config = ConfigDict(extra="forbid")

    content: Body
    parent_comment_id: int | None = None


class CommentUpdate(BaseModel):
    """Body for editing a comment. Only the text can change."""

    model_config = ConfigDict(extra="forbid")

    content: Body
