"""ORM model for public.community_profs."""

from sqlalchemy.orm import Mapped, mapped_column

from app.models import Base


class CommunityProf(Base):
    """Links a professor to a community (course) they teach. Each pair is unique."""

    __tablename__ = "community_profs"

    community_prof_id: Mapped[int] = mapped_column(primary_key=True)
    community_id: Mapped[int]
    prof_id: Mapped[str]
