"""Routes for /users."""

from fastapi import APIRouter, HTTPException, status

from app.deps import CommunityRepoDep, CurrentUserIdDep, UserRepoDep
from app.models.community import Community
from app.models.user import User
from app.schemas.communities import CommunityRead
from app.schemas.users import UserRead, UserUpdate

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/me", response_model=UserRead)
async def get_me(user_id: CurrentUserIdDep, repo: UserRepoDep) -> User:
    """Return the signed-in user's profile."""
    user = await repo.get_by_id(user_id)
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Profile not found")
    return user

@router.patch("/me", response_model=UserRead)
async def update_me(user_id: CurrentUserIdDep, changes: UserUpdate, repo: UserRepoDep) -> User:
    """Change fields on the signed-in user's profile. Fields left out stay unchanged."""
    user = await repo.get_by_id(user_id)
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Profile not found")
    return await repo.update(user, changes.model_dump(exclude_unset=True))


@router.get("/me/communities", response_model=list[CommunityRead])
async def list_my_communities(user_id: CurrentUserIdDep, repo: CommunityRepoDep) -> list[Community]:
    """Return the communities the signed-in user has joined."""
    return await repo.list_for_user(user_id)
