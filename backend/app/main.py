"""Central FastAPI application entry point for SIGNALKAVACH."""

from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_v1_router
from app.core.config import Settings, get_settings
from app.core.errors import register_exception_handlers
from app.db.init_db import ensure_tables_created
from app.db.session import dispose_engine

logger = logging.getLogger("signalkavach.api")


def _configure_logging(level: str) -> None:
    logging.basicConfig(
        level=getattr(logging, level, logging.INFO),
        format="%(asctime)s %(levelname)s %(name)s %(message)s",
    )


def create_app(settings: Settings | None = None) -> FastAPI:
    """Create and configure a FastAPI application instance."""
    active_settings = settings or get_settings()
    _configure_logging(active_settings.log_level)

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
        logger.info(
            "Starting %s v%s (env=%s)",
            active_settings.app_name,
            active_settings.app_version,
            active_settings.app_env,
        )
        if active_settings.app_env == "development":
            ensure_tables_created()
        try:
            yield
        finally:
            dispose_engine()
            logger.info("Stopped %s", active_settings.app_name)

    app = FastAPI(
        title="SIGNALKAVACH API",
        description=(
            "Digital payment fraud prevention and response platform API. "
            "Mission 01 provides the service foundation and health-check contract only."
        ),
        version=active_settings.app_version,
        docs_url=active_settings.docs_url,
        redoc_url=active_settings.redoc_url,
        openapi_url=active_settings.openapi_url,
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=active_settings.cors_origins_list,
        allow_credentials=False,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Accept", "Content-Type"],
    )

    @app.middleware("http")
    async def add_security_headers(
        request: Request,
        call_next: Callable[[Request], Awaitable[Response]],
    ) -> Response:
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "no-referrer")
        if request.url.path.startswith(active_settings.api_v1_prefix):
            response.headers.setdefault("Cache-Control", "no-store")
        return response

    app.dependency_overrides[get_settings] = lambda: active_settings
    register_exception_handlers(app)
    app.include_router(api_v1_router, prefix=active_settings.api_v1_prefix)

    return app


app = create_app()
