"""Routes for joining and leaving communities."""

from fastapi import APIRouter, HTTPException, status

from app.deps import CommunityDep, CurrentUserIdDep, MemberRepoDep

router = APIRouter(prefix="/communities/{slug}/members", tags=["members"])


@router.post("/me", status_code=status.HTTP_204_NO_CONTENT)
async def join_community(
    user_id: CurrentUserIdDep, community: CommunityDep, repo: MemberRepoDep
) -> None:
    """Add the signed-in user to the community. 409 if already a member."""
    await repo.add(user_id, community.community_id)


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
async def leave_community(
    user_id: CurrentUserIdDep, community: CommunityDep, repo: MemberRepoDep
) -> None:
    """Remove the signed-in user from the community. 404 if not a member."""
    if not await repo.remove(user_id, community.community_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Not a member of this community")
