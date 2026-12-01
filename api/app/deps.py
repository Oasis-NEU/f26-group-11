"""FastAPI dependencies, using Annotated aliases"""

from typing import Annotated
from uuid import UUID

from fastapi import Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import get_current_user_id
from app.db import get_session
from app.models.community import Community
from app.models.post import Post

# repo imports
from app.repositories.communities import CommunityRepository
from app.repositories.community_members import CommunityMemberRepository
from app.repositories.posts import PostRepository
from app.repositories.users import UserRepository
from app.repositories.votes import VoteRepository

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


def get_post_repo(session: SessionDep) -> PostRepository:
    """Give a route a PostRepository bound to this request's session."""
    return PostRepository(session)


PostRepoDep = Annotated[PostRepository, Depends(get_post_repo)]


async def get_post(post_id: int, repo: PostRepoDep) -> Post:
    """Load the post named in the URL, or raise 404."""
    post = await repo.get_by_id(post_id)
    if post is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Post not found")
    return post


PostDep = Annotated[Post, Depends(get_post)]


async def get_own_post(user_id: CurrentUserIdDep, post: PostDep) -> Post:
    """Load the post named in the URL, or raise 403 if the signed-in user didn't write it."""
    if post.author_id != user_id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You can only change your own posts")
    return post


OwnPostDep = Annotated[Post, Depends(get_own_post)]


def get_vote_repo(session: SessionDep) -> VoteRepository:
    """Give a route a VoteRepository bound to this request's session."""
    return VoteRepository(session)


VoteRepoDep = Annotated[VoteRepository, Depends(get_vote_repo)]
