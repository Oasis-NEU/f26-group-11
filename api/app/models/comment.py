"""ORM model for public.comments."""

from datetime import datetime
from typing import ClassVar
from uuid import UUID

from sqlalchemy import FetchedValue, func
from sqlalchemy.orm import Mapped, mapped_column

from app.models import Base


class Comment(Base):
    """A comment on a post.

    parent_comment_id is NULL for a top-level comment, else the comment it replies to.
    """

    __tablename__ = "comments"
    # read the trigger-set updated_at back after UPDATE
    __mapper_args__: ClassVar[dict] = {"eager_defaults": True}

    comment_id: Mapped[int] = mapped_column(primary_key=True)
    post_id: Mapped[int]
    author_id: Mapped[UUID]
    parent_comment_id: Mapped[int | None]
    content: Mapped[str]
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), server_onupdate=FetchedValue()
    )
