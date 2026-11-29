"""FastAPI dependencies, using Annotated aliases"""

from typing import Annotated
from uuid import UUID

from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import get_current_user_id
from app.db import get_session

# repo imports
from app.repositories.communities import CommunityRepository

SessionDep = Annotated[AsyncSession, Depends(get_session, scope="function")]
CurrentUserIdDep = Annotated[UUID, Depends(get_current_user_id)]


# DB table repos
def get_community_repo(session: SessionDep) -> CommunityRepository:
    return CommunityRepository(session)


CommunityRepoDep = Annotated[CommunityRepository, Depends(get_community_repo)]
