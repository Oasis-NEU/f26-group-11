"""ORM model for public.professors"""

from sqlalchemy.orm import Mapped, mapped_column

from app.models import Base


class Professor(Base):
    __tablename__ = "professors"

    prof_id: Mapped[str] = mapped_column(primary_key=True)
    email: Mapped[str | None]
    first_name: Mapped[str | None]
    last_name: Mapped[str | None]
