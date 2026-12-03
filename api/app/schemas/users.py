"""API response models for /users."""

from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class UserRead(BaseModel):
    """The signed-in user's own profile."""

    model_config = ConfigDict(from_attributes=True)

    user_id: UUID
    email: str
    first_name: str | None
    last_name: str | None
    year: str | None
    major: str | None
    minor: str | None
    display_name: str | None
    bio: str | None
    avatar_url: str | None

class UserUpdate(BaseModel):
    """Profile fields a user may change. Fields left out of the request stay unchanged."""

    model_config = ConfigDict(extra="forbid")

    first_name: str | None = Field(default=None, max_length=100)
    last_name: str | None = Field(default=None, max_length=100)
    year: str | None = Field(default=None, max_length=20)
    major: str | None = Field(default=None, max_length=100)
    minor: str | None = Field(default=None, max_length=100)
    display_name: str | None = Field(default=None, max_length=50)
    bio: str | None = Field(default=None, max_length=1000)
    avatar_url: str | None = Field(default=None, max_length=2048)