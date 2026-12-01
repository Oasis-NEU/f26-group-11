"""Routes for posts: the community feed, and reading, writing and deleting single posts."""

from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, status

from app.deps import (
    CommunityDep,
    CurrentUserIdDep,
    MemberRepoDep,
    OwnPostDep,
    PostDep,
    PostRepoDep,
)
from app.models.post import Post
from app.schemas.posts import PostCreate, PostRead, PostUpdate

router = APIRouter(tags=["posts"])


@router.get("/communities/{slug}/posts", response_model=list[PostRead])
async def list_posts(
    _user_id: CurrentUserIdDep,
    community: CommunityDep,
    repo: PostRepoDep,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    before: datetime | None = None,
) -> list[Post]:
    """Newest posts first. For the next page, pass the last post's created_at as before."""
    return await repo.list_for_community(community.community_id, limit, before)


@router.post(
    "/communities/{slug}/posts", response_model=PostRead, status_code=status.HTTP_201_CREATED
)
async def create_post(
    user_id: CurrentUserIdDep,
    community: CommunityDep,
    body: PostCreate,
    posts: PostRepoDep,
    members: MemberRepoDep,
) -> Post:
    """Create a post in the community. Only members can post."""
    if not await members.is_member(user_id, community.community_id):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Join this community to post")
    return await posts.create(user_id, community.community_id, body.title, body.content)


@router.get("/posts/{post_id}", response_model=PostRead)
async def get_post(_user_id: CurrentUserIdDep, post: PostDep) -> Post:
    """Return one post."""
    return post


@router.patch("/posts/{post_id}", response_model=PostRead)
async def update_post(post: OwnPostDep, changes: PostUpdate, repo: PostRepoDep) -> Post:
    """Edit your own post. Omitted or null fields stay unchanged."""
    return await repo.update(post, changes.model_dump(exclude_none=True))


@router.delete("/posts/{post_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_post(post: OwnPostDep, repo: PostRepoDep) -> None:
    """Delete your own post."""
    await repo.delete(post)
