"""ORM model for public.communities"""

from datetime import datetime

from sqlalchemy.orm import Mapped, mapped_column

from app.models import Base


class Community(Base):
    __tablename__ = "communities"

    community_id: Mapped[int] = mapped_column(primary_key=True)
    course_code: Mapped[str]
    course_name: Mapped[str]
    slug: Mapped[str]
    description: Mapped[str | None]
    created_at: Mapped[datetime]
