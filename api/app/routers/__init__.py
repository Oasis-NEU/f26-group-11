"""Collects every router"""

from fastapi import APIRouter

from app.routers import comments, communities, health, members, posts, users, votes

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(health.router)
api_router.include_router(communities.router)
api_router.include_router(users.router)
api_router.include_router(members.router)
api_router.include_router(posts.router)
api_router.include_router(votes.router)
api_router.include_router(comments.router)
# TODO: INCLUDE LATER TABLES
