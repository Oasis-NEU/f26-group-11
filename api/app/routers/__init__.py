"""Collects every router"""

from fastapi import APIRouter

from app.routers import communities, health, users

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(health.router)
api_router.include_router(communities.router)
api_router.include_router(users.router)
# TODO: INCLUDE LATER TABLES
