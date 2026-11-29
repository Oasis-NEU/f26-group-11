"""FastAPI dependencies, using Annotated aliases"""

from typing import Annotated
from uuid import UUID

from fastapi import Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import get_current_user_id
from app.db import get_session
from app.models.community import Community

# repo imports
from app.repositories.communities import CommunityRepository
from app.repositories.community_members import CommunityMemberRepository
from app.repositories.users import UserRepository

SessionDep = Annotated[AsyncSession, Depends(get_session, scope="function")]
CurrentUserIdDep = Annotated[UUID, Depends(get_current_user_id)]


# DB table repos
def get_community_repo(session: SessionDep) -> CommunityRepository:
    """Give a route a CommunityRepository bound to this request's session."""
    return CommunityRepository(session)

CommunityRepoDep = Annotated[CommunityRepository, Depends(get_community_repo)]

def get_user_repo(session: SessionDep) -> UserRepository:
    """Give a route a UserRepository bound to this request's session."""
    return UserRepository(session)

UserRepoDep = Annotated[UserRepository, Depends(get_user_repo)]


def get_member_repo(session: SessionDep) -> CommunityMemberRepository:
    """Give a route a CommunityMemberRepository bound to this request's session."""
    return CommunityMemberRepository(session)


MemberRepoDep = Annotated[CommunityMemberRepository, Depends(get_member_repo)]


async def get_community(slug: str, repo: CommunityRepoDep) -> Community:
    """Load the community named in the URL, or raise 404."""
    community = await repo.get_by_slug(slug)
    if community is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Community not found")
    return community


CommunityDep = Annotated[Community, Depends(get_community)]
