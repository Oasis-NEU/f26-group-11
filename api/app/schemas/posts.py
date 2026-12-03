"""API request and response models for posts."""

from datetime import datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, StringConstraints

Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=300)]
Content = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=10_000)]


class PostRead(BaseModel):
    """A post as the API returns it, with its vote score and the viewer's own vote."""

    model_config = ConfigDict(from_attributes=True)

    post_id: int
    author_id: UUID
    community_id: int
    title: str
    content: str
    created_at: datetime
    updated_at: datetime
    score: int
    author_name: str | None
    my_vote: Literal[-1, 1] | None


class PostCreate(BaseModel):
    """Body for a new post. The community comes from the URL and the author from the token."""

    model_config = ConfigDict(extra="forbid")

    title: Title
    content: Content


class PostUpdate(BaseModel):
    """Body for editing a post. Omitted or null fields stay unchanged."""

    model_config = ConfigDict(extra="forbid")

    title: Title | None = None
    content: Content | None = None
