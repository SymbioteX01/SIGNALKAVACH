"""Service layer for API health reporting."""

from app.core.config import Settings
from app.schemas.health import HealthResponse


def get_health_status(settings: Settings) -> HealthResponse:
    """Build the standardized health payload from runtime metadata."""
    return HealthResponse(
        status="healthy",
        service=settings.app_name,
        version=settings.app_version,
    )
