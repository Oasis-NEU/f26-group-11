"""SQLAlchemy ORM models"""

from datetime import datetime
from typing import ClassVar

from sqlalchemy import DateTime
from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    """Base class for all models"""

    # every timestamp in the schema is TIMESTAMPTZ
    type_annotation_map: ClassVar[dict] = {datetime: DateTime(timezone=True)}
