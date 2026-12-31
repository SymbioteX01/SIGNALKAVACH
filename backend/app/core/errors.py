"""Structured, non-leaking HTTP error handling for the FastAPI application."""

import logging
from typing import Any

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

logger = logging.getLogger("signalkavach.errors")

_HTTP_STATUS_CODES: dict[int, tuple[str, str]] = {
    status.HTTP_400_BAD_REQUEST: ("bad_request", "The request could not be processed."),
    status.HTTP_401_UNAUTHORIZED: ("unauthorized", "Authentication is required."),
    status.HTTP_403_FORBIDDEN: ("forbidden", "You do not have permission to access this resource."),
    status.HTTP_404_NOT_FOUND: ("not_found", "The requested resource was not found."),
    status.HTTP_405_METHOD_NOT_ALLOWED: ("method_not_allowed", "HTTP method not allowed for this route."),
}


def build_error_payload(
    code: str,
    message: str,
    details: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """Create a consistent JSON error envelope without internal metadata."""
    error_body: dict[str, Any] = {
        "code": code,
        "message": message,
    }
    if details:
        error_body["details"] = details
    return {"error": error_body}


def register_exception_handlers(app: FastAPI) -> None:
    """Attach global exception handlers that prevent internal details from leaking."""

    @app.exception_handler(StarletteHTTPException)
    async def http_exception_handler(
        _request: Request,
        exc: StarletteHTTPException,
    ) -> JSONResponse:
        code, default_message = _HTTP_STATUS_CODES.get(
            exc.status_code,
            ("http_error", "The request failed."),
        )
        # Preserve explicit client-facing 400 details; keep other status messages standardized.
        if (
            exc.status_code == status.HTTP_400_BAD_REQUEST
            and isinstance(exc.detail, str)
            and exc.detail.strip()
        ):
            message = exc.detail
        elif (
            exc.status_code < 500
            and isinstance(exc.detail, str)
            and exc.status_code not in _HTTP_STATUS_CODES
        ):
            message = exc.detail
        else:
            message = default_message
        return JSONResponse(
            status_code=exc.status_code,
            content=build_error_payload(code=code, message=message),
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(
        _request: Request,
        exc: RequestValidationError,
    ) -> JSONResponse:
        sanitized_details = [
            {
                "field": ".".join(str(part) for part in err.get("loc", ())),
                "message": str(err.get("msg", "Invalid value.")),
            }
            for err in exc.errors()
        ]
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            content=build_error_payload(
                code="validation_error",
                message="Request validation failed.",
                details=sanitized_details,
            ),
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(
        request: Request,
        exc: Exception,
    ) -> JSONResponse:
        logger.error(
            "Unhandled exception during %s %s (%s)",
            request.method,
            request.url.path,
            type(exc).__name__,
        )
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content=build_error_payload(
                code="internal_server_error",
                message="An unexpected internal error occurred.",
            ),
        )
