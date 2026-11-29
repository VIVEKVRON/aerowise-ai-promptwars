"""Typed application configuration for AeroWise AI backend."""

import os
from dataclasses import dataclass, field


def _parse_origins(raw: str) -> list[str]:
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


@dataclass(frozen=True)
class Settings:
    """Runtime settings loaded from environment variables."""

    app_title: str = "AeroWise AI API"
    app_version: str = "1.4.0"
    gemini_model_candidates: tuple[str, ...] = (
        "gemini-3.6-flash",
        "gemini-3.5-flash",
        "gemini-3.1-flash-lite",
        "gemini-3.8-flash",
    )
    gemini_timeout_ms: int = 20000
    aqi_cache_ttl_seconds: int = 600
    routine_cache_ttl_seconds: int = 600
    http_timeout_seconds: float = 6.0
    rate_limit_requests: int = 30
    rate_limit_window_seconds: int = 60
    allowed_origins: list[str] = field(
        default_factory=lambda: _parse_origins(
            os.getenv(
                "ALLOWED_ORIGINS",
                "http://localhost:5173,http://127.0.0.1:5173,https://aerowise-ai.onrender.com",
            )
        )
    )

    @property
    def gemini_api_key(self) -> str:
        """Read the active Gemini API key from environment."""
        return os.getenv("GEMINI_API_KEY", "").strip()

    @property
    def gemini_configured(self) -> bool:
        """Return True when a non-placeholder Gemini API key is configured."""
        key = self.gemini_api_key
        return bool(key and key != "your_gemini_api_key_here")

    @property
    def rate_limit_enabled(self) -> bool:
        """Disable automatic rate limiting under pytest unless explicitly toggled."""
        if os.getenv("PYTEST_CURRENT_TEST") and os.getenv("ENABLE_TEST_RATE_LIMIT") != "1":
            return False
        return os.getenv("RATE_LIMIT_ENABLED", "1") == "1"


settings = Settings()
