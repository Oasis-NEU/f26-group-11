"""Routes for /users."""

from fastapi import APIRouter, HTTPException, status

from app.deps import CurrentUserIdDep, UserRepoDep
from app.models.user import User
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