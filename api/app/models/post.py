"""ORM model for public.posts."""

from datetime import datetime
from typing import ClassVar
from uuid import UUID

from sqlalchemy import FetchedValue, func
from sqlalchemy.orm import Mapped, mapped_column

from app.models import Base


class Post(Base):
    """A post in a community. A database trigger sets updated_at on every UPDATE."""

    __tablename__ = "posts"
    # read the trigger-set updated_at back after UPDATE
    __mapper_args__: ClassVar[dict] = {"eager_defaults": True}

    post_id: Mapped[int] = mapped_column(primary_key=True)
    author_id: Mapped[UUID]
    community_id: Mapped[int]
    title: Mapped[str]
    content: Mapped[str]
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), server_onupdate=FetchedValue()
    )
