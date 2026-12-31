"""Health-check endpoint for API v1."""

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.schemas.health import HealthResponse
from app.services.health_service import get_health_status

router = APIRouter(tags=["health"])


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Check API service health",
)
def read_health(settings: Settings = Depends(get_settings)) -> HealthResponse:
    """Return service liveness metadata without exposing secrets or internals."""
    return get_health_status(settings)
