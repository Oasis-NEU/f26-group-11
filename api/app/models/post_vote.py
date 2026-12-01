"""ORM model for public.post_votes."""

from datetime import datetime
from uuid import UUID

from sqlalchemy import SmallInteger, func
from sqlalchemy.orm import Mapped, mapped_column

from app.models import Base


class PostVote(Base):
    """One user's +1 or -1 on one post. Each (user_id, post_id) pair is unique."""

    __tablename__ = "post_votes"

    vote_id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[UUID]
    post_id: Mapped[int]
    value: Mapped[int] = mapped_column(SmallInteger)
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(server_default=func.now())
