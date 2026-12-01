"""Routes for voting on posts."""

from fastapi import APIRouter, status

from app.deps import CurrentUserIdDep, PostDep, VoteRepoDep
from app.schemas.votes import VoteIn

router = APIRouter(prefix="/posts/{post_id}/vote", tags=["votes"])


@router.put("", status_code=status.HTTP_204_NO_CONTENT)
async def cast_vote(
    user_id: CurrentUserIdDep, post: PostDep, body: VoteIn, repo: VoteRepoDep
) -> None:
    """Upvote (1) or downvote (-1) a post. Voting again replaces the old vote."""
    await repo.set_vote(user_id, post.post_id, body.value)


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
async def remove_vote(user_id: CurrentUserIdDep, post: PostDep, repo: VoteRepoDep) -> None:
    """Remove your vote. Succeeds even if you hadn't voted."""
    await repo.remove(user_id, post.post_id)
