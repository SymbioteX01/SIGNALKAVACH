"""Schemas for the service health endpoint."""

from typing import Literal

from pydantic import BaseModel


class HealthResponse(BaseModel):
    """Contract returned by GET /api/v1/health."""

    status: Literal["healthy"]
    service: str
    version: str
