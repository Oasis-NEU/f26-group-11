"""ORM model for public.users."""

from uuid import UUID

from sqlalchemy.orm import Mapped, mapped_column

from app.models import Base


class User(Base):
    """A student profile. A database trigger creates one row per Supabase auth user."""

    __tablename__ = "users"

    user_id: Mapped[UUID] = mapped_column(primary_key=True)
    email: Mapped[str]
    first_name: Mapped[str | None]
    last_name: Mapped[str | None]
    year: Mapped[str | None]
    major: Mapped[str | None]
    minor: Mapped[str | None]
    display_name: Mapped[str | None]
    bio: Mapped[str | None]
    avatar_url: Mapped[str | None]