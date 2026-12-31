"""Tests for application startup, health endpoint, CORS, config, and error safety."""

from fastapi.testclient import TestClient
from pydantic import ValidationError
import pytest

from app.core.config import Settings
from app.db.session import build_engine
from app.main import create_app


def test_health_endpoint_returns_expected_payload(client: TestClient) -> None:
    response = client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "healthy",
        "service": "signalkavach-api",
        "version": "0.1.0",
    }
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["x-frame-options"] == "DENY"
    assert response.headers["referrer-policy"] == "no-referrer"
    assert response.headers["cache-control"] == "no-store"


def test_unknown_route_returns_structured_404(client: TestClient) -> None:
    response = client.get("/api/v1/nonexistent")

    assert response.status_code == 404
    assert response.json() == {
        "error": {
            "code": "not_found",
            "message": "The requested resource was not found.",
        }
    }


def test_method_not_allowed_returns_structured_405(client: TestClient) -> None:
    response = client.post("/api/v1/health")

    assert response.status_code == 405
    assert response.json() == {
        "error": {
            "code": "method_not_allowed",
            "message": "HTTP method not allowed for this route.",
        }
    }


def test_unhandled_exception_does_not_leak_internal_details(test_settings: Settings) -> None:
    app = create_app(settings=test_settings)

    @app.get("/api/v1/boom")
    def trigger_boom() -> None:
        raise RuntimeError("SECRET_INTERNAL_TOKEN_VALUE_DO_NOT_EXPOSE")

    with TestClient(app, raise_server_exceptions=False) as safe_client:
        response = safe_client.get("/api/v1/boom")

    assert response.status_code == 500
    body = response.json()
    assert body == {
        "error": {
            "code": "internal_server_error",
            "message": "An unexpected internal error occurred.",
        }
    }
    assert "SECRET_INTERNAL_TOKEN_VALUE_DO_NOT_EXPOSE" not in response.text
    assert "Traceback" not in response.text


def test_cors_allows_configured_origin_and_rejects_unlisted_origin(client: TestClient) -> None:
    allowed = client.get(
        "/api/v1/health",
        headers={"Origin": "http://localhost:5173"},
    )
    assert allowed.status_code == 200
    assert allowed.headers.get("access-control-allow-origin") == "http://localhost:5173"

    blocked = client.get(
        "/api/v1/health",
        headers={"Origin": "https://untrusted.example"},
    )
    assert blocked.status_code == 200
    assert blocked.headers.get("access-control-allow-origin") is None


def test_wildcard_cors_is_rejected() -> None:
    with pytest.raises(ValidationError):
        Settings(cors_origins="*")


def test_production_mode_disables_interactive_docs() -> None:
    prod_settings = Settings(
        app_env="production",
        cors_origins="https://signalkavach.example",
    )
    app = create_app(settings=prod_settings)
    assert app.docs_url is None
    assert app.redoc_url is None
    assert app.openapi_url is None


def test_custom_api_prefix_is_respected() -> None:
    settings = Settings(
        app_env="test",
        api_v1_prefix="/custom/v1",
        cors_origins="http://localhost:5173",
    )
    app = create_app(settings=settings)
    with TestClient(app) as custom_client:
        response = custom_client.get("/custom/v1/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_sqlite_engine_builder_works_in_memory() -> None:
    engine = build_engine("sqlite:///:memory:")
    with engine.connect() as conn:
        result = conn.exec_driver_sql("SELECT 1").scalar_one()
    engine.dispose()
    assert result == 1
