"""API response models for /communities"""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class CommunityRead(BaseModel):
    """read model for communities"""

    model_config = ConfigDict(from_attributes=True)  # reads directly from SQLAlchemy attributes

    community_id: int
    course_code: str
    course_name: str
    slug: str
    description: str | None
    created_at: datetime
