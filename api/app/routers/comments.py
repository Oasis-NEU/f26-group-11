"""Routes for comments: listing and adding them on a post, and editing or deleting your own."""

from typing import Any

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import Row

from app.deps import CommentRepoDep, CurrentUserIdDep, MemberRepoDep, OwnCommentDep, PostDep
from app.schemas.comments import CommentCreate, CommentRead, CommentUpdate

router = APIRouter(tags=["comments"])


@router.get("/posts/{post_id}/comments", response_model=list[CommentRead])
async def list_comments(
    _user_id: CurrentUserIdDep, post: PostDep, repo: CommentRepoDep
) -> list[Row[Any]]:
    """Every comment on the post, oldest first. Build the thread from parent_comment_id."""
    return await repo.list_for_post(post.post_id)


@router.post(
    "/posts/{post_id}/comments", response_model=CommentRead, status_code=status.HTTP_201_CREATED
)
async def create_comment(
    user_id: CurrentUserIdDep,
    post: PostDep,
    body: CommentCreate,
    comments: CommentRepoDep,
    members: MemberRepoDep,
) -> Row[Any]:
    """Comment on a post, or reply to a comment. Only members of the post's community can."""
    if not await members.is_member(user_id, post.community_id):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Join this community to comment")
    return await comments.create(post.post_id, user_id, body.content, body.parent_comment_id)


@router.patch("/comments/{comment_id}", response_model=CommentRead)
async def update_comment(
    comment: OwnCommentDep, body: CommentUpdate, repo: CommentRepoDep
) -> Row[Any]:
    """Edit your own comment."""
    return await repo.update(comment, body.content)


@router.delete("/comments/{comment_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_comment(comment: OwnCommentDep, repo: CommentRepoDep) -> None:
    """Delete your own comment and all replies under it."""
    await repo.delete(comment)
