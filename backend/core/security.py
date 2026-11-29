"""Security headers and sliding-window IP rate limiter middleware."""

import time
from collections import defaultdict, deque
from collections.abc import Awaitable, Callable

from fastapi import Request, Response
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from core.config import settings
from core.logging import get_logger

logger = get_logger("aerowise.security")

CSP_POLICY = (
    "default-src 'self'; "
    "script-src 'self'; "
    "style-src 'self' 'unsafe-inline'; "
    "img-src 'self' data:; "
    "font-src 'self' data:; "
    "connect-src 'self'; "
    "frame-ancestors 'none'; "
    "base-uri 'self'"
)

RATE_LIMITED_PATHS = {"/api/chat", "/api/routine"}


class InMemoryRateLimiter:
    """Sliding-window per-IP rate limiter protecting quota-sensitive AI routes."""

    def __init__(self) -> None:
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def reset(self) -> None:
        """Clear all recorded request timestamps."""
        self._hits.clear()

    def is_allowed(
        self,
        key: str,
        limit: int | None = None,
        window_seconds: int | None = None,
    ) -> tuple[bool, int]:
        """Return (allowed, retry_after_seconds) for the given client key."""
        max_requests = limit if limit is not None else settings.rate_limit_requests
        window = (
            window_seconds if window_seconds is not None else settings.rate_limit_window_seconds
        )
        now = time.monotonic()
        bucket = self._hits[key]

        while bucket and (now - bucket[0]) >= window:
            bucket.popleft()

        if len(bucket) >= max_requests:
            retry_after = max(1, int(window - (now - bucket[0])))
            return False, retry_after

        bucket.append(now)
        return True, 0


rate_limiter = InMemoryRateLimiter()


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Attach baseline browser hardening headers to every HTTP response."""

    async def dispatch(
        self,
        request: Request,
        call_next: Callable[[Request], Awaitable[Response]],
    ) -> Response:
        """Forward request and inject strict security headers onto response."""
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(self)"
        response.headers["Content-Security-Policy"] = CSP_POLICY
        return response


class RateLimitMiddleware(BaseHTTPMiddleware):
    """Enforce per-IP rate limits on quota-sensitive GenAI endpoints."""

    async def dispatch(
        self,
        request: Request,
        call_next: Callable[[Request], Awaitable[Response]],
    ) -> Response:
        """Reject excessive requests with HTTP 429 when rate limiting is enabled."""
        if request.url.path in RATE_LIMITED_PATHS and settings.rate_limit_enabled:
            client_ip = request.client.host if request.client else "unknown"
            allowed, retry_after = rate_limiter.is_allowed(f"{client_ip}:{request.url.path}")
            if not allowed:
                logger.warning("Rate limit exceeded for %s on %s", client_ip, request.url.path)
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Too many AI requests. Please retry shortly."},
                    headers={"Retry-After": str(retry_after)},
                )
        return await call_next(request)
