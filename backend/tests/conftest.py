"""Shared pytest fixtures for SIGNALKAVACH backend tests."""

from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app


@pytest.fixture
def test_settings() -> Settings:
    """Provide isolated test settings without reading host secrets."""
    return Settings(
        app_name="signalkavach-api",
        app_version="0.1.0",
        app_env="test",
        api_v1_prefix="/api/v1",
        cors_origins="http://localhost:5173,http://127.0.0.1:5173",
        database_url="sqlite:///:memory:",
        log_level="WARNING",
    )


@pytest.fixture
def client(test_settings: Settings) -> Generator[TestClient, None, None]:
    """Yield a FastAPI TestClient wired to isolated test settings."""
    app = create_app(settings=test_settings)
    with TestClient(app) as test_client:
        yield test_client
