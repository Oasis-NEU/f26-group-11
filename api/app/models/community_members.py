"""ORM model for public.community_members."""

from datetime import datetime
from uuid import UUID

from sqlalchemy import func
from sqlalchemy.orm import Mapped, mapped_column

from app.models import Base


class CommunityMember(Base):
    """One user's membership in one community. Each (user_id, community_id) pair is unique."""

    __tablename__ = "community_members"

    membership_id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[UUID]
    community_id: Mapped[int]
    role: Mapped[str] = mapped_column(server_default="member")
    joined_at: Mapped[datetime] = mapped_column(server_default=func.now())