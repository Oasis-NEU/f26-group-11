"""Read-only routes for communities"""

from fastapi import APIRouter, HTTPException, status

from app.deps import CommunityRepoDep
from app.models.community import Community
from app.schemas.communities import CommunityRead

router = APIRouter(prefix="/communities", tags=["communities"])


@router.get("", response_model=list[CommunityRead])
async def list_communities(repo: CommunityRepoDep) -> list[Community]:
    """listing every community by course code"""
    return await repo.list_all()


@router.get("/{slug}", response_model=CommunityRead)
async def get_community(slug: str, repo: CommunityRepoDep) -> Community:
    """return community by slug"""
    community = await repo.get_by_slug(slug)
    if community is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Community not found")
    return community
