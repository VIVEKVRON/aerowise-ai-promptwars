"""Typed custom exceptions and FastAPI exception handlers."""

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from core.logging import get_logger

logger = get_logger("aerowise.exceptions")


class AeroWiseError(Exception):
    """Base domain exception for AeroWise AI backend services."""

    def __init__(self, message: str, status_code: int = 500) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class UpstreamServiceError(AeroWiseError):
    """Raised when an external weather/AI provider call fails."""

    def __init__(self, message: str = "Upstream provider unavailable") -> None:
        super().__init__(message=message, status_code=502)


class RateLimitExceededError(AeroWiseError):
    """Raised when an IP exceeds the configured request quota."""

    def __init__(self, retry_after_seconds: int = 60) -> None:
        super().__init__(
            message=f"Rate limit exceeded. Retry in {retry_after_seconds}s.",
            status_code=429,
        )
        self.retry_after_seconds = retry_after_seconds


def register_exception_handlers(app: FastAPI) -> None:
    """Attach global typed exception handlers to the FastAPI application."""

    @app.exception_handler(AeroWiseError)
    async def aerowise_error_handler(_request: Request, exc: AeroWiseError) -> JSONResponse:
        logger.warning("Handled AeroWiseError (%s): %s", exc.status_code, exc.message)
        return JSONResponse(status_code=exc.status_code, content={"detail": exc.message})

    @app.exception_handler(Exception)
    async def unhandled_error_handler(_request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled server error: %s", exc)
        return JSONResponse(
            status_code=500,
            content={"detail": "An unexpected internal error occurred."},
        )
