"""API response models for /professors"""

from pydantic import BaseModel, ConfigDict


class ProfessorRead(BaseModel):
    """
    read model for professors
    email is ignored for security reasons
    """

    model_config = ConfigDict(from_attributes=True)

    prof_id: str
    first_name: str | None
    last_name: str | None
