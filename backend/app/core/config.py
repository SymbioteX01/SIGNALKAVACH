"""Centralized environment-based settings for SIGNALKAVACH API."""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]
REPO_ROOT = BACKEND_DIR.parent


class Settings(BaseSettings):
    """Validated runtime configuration loaded from environment variables or .env."""

    model_config = SettingsConfigDict(
        env_file=(REPO_ROOT / ".env", BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "signalkavach-api"
    app_version: str = "0.1.0"
    app_env: Literal["development", "test", "production"] = "development"
    api_v1_prefix: str = "/api/v1"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    database_url: str = "sqlite:///./signalkavach.db"
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"] = "INFO"
    max_upload_bytes: int = 5 * 1024 * 1024
    max_text_length: int = 4000
    max_url_length: int = 2048
    anthropic_api_key: str | None = None
    anthropic_model: str = "claude-3-5-haiku-latest"
    anthropic_timeout_seconds: float = 12.0
    evidence_storage_dir: str = "./storage/evidence"
    rate_limit_per_minute: int = 120

    @field_validator("api_v1_prefix")
    @classmethod
    def validate_api_prefix(cls, value: str) -> str:
        normalized = value.strip().rstrip("/")
        if not normalized.startswith("/"):
            raise ValueError("API_V1_PREFIX must start with '/'.")
        if not normalized:
            raise ValueError("API_V1_PREFIX must not be empty.")
        return normalized

    @field_validator("cors_origins")
    @classmethod
    def validate_cors_origins(cls, value: str) -> str:
        origins = [origin.strip().rstrip("/") for origin in value.split(",") if origin.strip()]
        if not origins:
            raise ValueError("CORS_ORIGINS must contain at least one explicit origin.")
        for origin in origins:
            if "*" in origin:
                raise ValueError("Wildcard CORS origins are not permitted.")
            if not (origin.startswith("http://") or origin.startswith("https://")):
                raise ValueError(
                    f"Invalid CORS origin scheme for '{origin}'. Expected http:// or https://."
                )
        return ",".join(origins)

    @property
    def cors_origins_list(self) -> list[str]:
        """Return validated CORS origins as a list."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def is_production(self) -> bool:
        """Return True when running in production mode."""
        return self.app_env == "production"

    @property
    def docs_url(self) -> str | None:
        """Expose interactive OpenAPI docs only outside production."""
        return None if self.is_production else "/docs"

    @property
    def redoc_url(self) -> str | None:
        """Expose ReDoc only outside production."""
        return None if self.is_production else "/redoc"

    @property
    def openapi_url(self) -> str | None:
        """Expose OpenAPI schema only outside production."""
        return None if self.is_production else f"{self.api_v1_prefix}/openapi.json"


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
