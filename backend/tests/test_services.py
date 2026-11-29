"""Unit tests for AQI caching, Open-Meteo mocking, and GenAI fallbacks."""

import pytest

from models import FamilyProfile, RoutineRequest
from services.aqi_service import clear_aqi_cache, fetch_aqi_for_city
from services.genai_service import clear_routine_cache, generate_routine


class _MockResponse:
    def __init__(self, payload: dict):
        self._payload = payload

    def raise_for_status(self) -> None:
        return None

    def json(self) -> dict:
        return self._payload


class _MockHttpClient:
    def __init__(self):
        self.calls = 0

    async def get(self, url: str, params=None):
        self.calls += 1
        if "geocoding-api" in url:
            return _MockResponse(
                {"results": [{"name": "Tokyo", "latitude": 35.68, "longitude": 139.69}]}
            )
        return _MockResponse({"current": {"pm2_5": 24.5, "pm10": 42.0, "us_aqi": 78}})


@pytest.mark.asyncio
async def test_open_meteo_fetch_and_ttl_cache():
    clear_aqi_cache()
    mock_client = _MockHttpClient()

    first = await fetch_aqi_for_city("Tokyo", live=True, client=mock_client)
    second = await fetch_aqi_for_city("Tokyo", live=True, client=mock_client)

    assert first.city == "Tokyo"
    assert first.aqi == 78
    assert first.source == "open-meteo"
    assert first.alert_level == "moderate"
    assert second.aqi == 78
    # Only 2 HTTP calls total (geo + aq) because second call hit the 10-min TTL cache
    assert mock_client.calls == 2


@pytest.mark.asyncio
async def test_routine_ttl_cache_and_fallback(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    clear_routine_cache()

    req = RoutineRequest(
        city="Mumbai",
        aqi=186,
        pm25=98.0,
        family_profile=FamilyProfile(),
    )
    res1 = await generate_routine(req)
    res2 = await generate_routine(req)

    assert res1.source == "fallback"
    assert len(res1.routines) == 4
    assert res1 is res2
