"""API request model for votes."""

from typing import Literal

from pydantic import BaseModel, ConfigDict


class VoteIn(BaseModel):
    """Body for casting or changing a vote."""

    model_config = ConfigDict(extra="forbid")

    value: Literal[-1, 1]
