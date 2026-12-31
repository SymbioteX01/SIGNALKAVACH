"""Aggregate router for API v1."""

from fastapi import APIRouter

from app.api.v1.health import router as health_router
from app.api.v1.scans import router as scans_router

api_v1_router = APIRouter()
api_v1_router.include_router(health_router)
api_v1_router.include_router(scans_router)
