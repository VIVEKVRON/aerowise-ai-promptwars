"""Security headers, CORS, rate limiting, and validation tests."""

from fastapi.testclient import TestClient

from core.security import InMemoryRateLimiter, rate_limiter
from main import app


def test_security_headers_present_on_health():
    with TestClient(app) as client:
        resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.headers["X-Content-Type-Options"] == "nosniff"
    assert resp.headers["X-Frame-Options"] == "DENY"
    assert resp.headers["Referrer-Policy"] == "strict-origin-when-cross-origin"
    assert "geolocation=(self)" in resp.headers["Permissions-Policy"]
    assert "frame-ancestors 'none'" in resp.headers["Content-Security-Policy"]


def test_rate_limiter_enforces_429_when_enabled(monkeypatch):
    monkeypatch.setenv("ENABLE_TEST_RATE_LIMIT", "1")
    rate_limiter.reset()
    limiter = InMemoryRateLimiter()
    for _ in range(3):
        allowed, retry = limiter.is_allowed("1.2.3.4:/api/chat", limit=3, window_seconds=60)
        assert allowed is True
        assert retry == 0
    allowed, retry = limiter.is_allowed("1.2.3.4:/api/chat", limit=3, window_seconds=60)
    assert allowed is False
    assert retry >= 1


def test_rate_limit_middleware_returns_429(monkeypatch):
    monkeypatch.setenv("ENABLE_TEST_RATE_LIMIT", "1")
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    rate_limiter.reset()
    payload = {
        "message": "Hello",
        "city": "New Delhi",
        "aqi": 418,
        "pm25": 390.0,
        "family_profile": {"family_name": "Sharma", "members_count": 4},
        "history": [],
    }
    with TestClient(app) as client:
        # Exhaust 30 requests quickly
        statuses = [client.post("/api/chat", json=payload).status_code for _ in range(31)]
    assert statuses[:30] == [200] * 30
    assert statuses[30] == 429
    rate_limiter.reset()


def test_oversized_chat_message_returns_422():
    payload = {
        "message": "x" * 601,
        "city": "New Delhi",
        "aqi": 418,
        "pm25": 390.0,
        "family_profile": {"family_name": "Sharma", "members_count": 4},
        "history": [],
    }
    with TestClient(app) as client:
        resp = client.post("/api/chat", json=payload)
    assert resp.status_code == 422


def test_cors_blocks_untrusted_origin():
    with TestClient(app) as client:
        resp = client.options(
            "/api/health",
            headers={
                "Origin": "https://evil.example.com",
                "Access-Control-Request-Method": "GET",
            },
        )
    assert "access-control-allow-origin" not in resp.headers
