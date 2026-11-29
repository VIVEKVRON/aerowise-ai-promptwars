"""Unit tests for AQI caching, Open-Meteo timeout fallbacks, and GenAI fallbacks."""

import httpx
import pytest

from core.exceptions import AeroWiseError, UpstreamServiceError
from models import ChatRequest, FamilyProfile, ImpactExplainRequest, RoutineRequest
from services.aqi_service import clear_aqi_cache, fetch_aqi_for_city
from services.genai_service import (
    clear_routine_cache,
    explain_impact,
    generate_chat_reply,
    generate_routine,
)


class _MockResponse:
    def __init__(self, payload: dict):
        self._payload = payload

    def raise_for_status(self) -> None:
        return None

    def json(self) -> dict:
        return self._payload


class _MockHttpClient:
    def __init__(self, fail: bool = False):
        self.calls = 0
        self.fail = fail

    async def get(self, url: str, params=None):
        self.calls += 1
        if self.fail:
            raise httpx.ReadTimeout("Open-Meteo timeout")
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
    assert mock_client.calls == 2


@pytest.mark.asyncio
async def test_open_meteo_timeout_falls_back_gracefully():
    clear_aqi_cache()
    timeout_client = _MockHttpClient(fail=True)

    preset_fb = await fetch_aqi_for_city("New Delhi", live=True, client=timeout_client)
    unknown_fb = await fetch_aqi_for_city("Atlantis", live=True, client=timeout_client)

    assert preset_fb.city == "New Delhi, NCR"
    assert preset_fb.aqi == 418
    assert preset_fb.source == "preset"

    assert unknown_fb.city == "Atlantis"
    assert unknown_fb.aqi == 156
    assert unknown_fb.source == "preset"
    assert len(unknown_fb.sensors) == 5


@pytest.mark.asyncio
async def test_routine_ttl_cache_and_chat_variants(monkeypatch):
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

    vent = await generate_chat_reply(
        ChatRequest(
            message="Calculate indoor ventilation window",
            city="Mumbai",
            aqi=186,
            pm25=98.0,
            family_profile=FamilyProfile(),
        )
    )
    diy = await generate_chat_reply(
        ChatRequest(
            message="DIY Air Purifier instructions",
            city="Mumbai",
            aqi=186,
            pm25=98.0,
            family_profile=FamilyProfile(),
        )
    )
    explain = await explain_impact(
        ImpactExplainRequest(
            city="Mumbai",
            aqi=186,
            active_routines=["Morning", "Commute"],
            total_co2_kg=5.6,
            total_pm25_pct=50,
            total_eco_points=80,
            family_profile=FamilyProfile(),
        )
    )

    assert "1:00 PM" in vent.reply
    assert "MERV-13" in diy.reply
    assert "50%" in explain.explanation


def test_custom_exception_types():
    err = UpstreamServiceError("Open-Meteo down")
    assert isinstance(err, AeroWiseError)
    assert err.status_code == 502
