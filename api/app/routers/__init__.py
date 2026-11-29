"""Collects every router"""

from fastapi import APIRouter

from app.routers import health

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(health.router)
# TODO: INCLUDE LATER TABLES
