"""API integration tests for FastAPI endpoints and validation."""

import pytest
from fastapi.testclient import TestClient

from main import app
from services.aqi_service import clear_aqi_cache
from services.genai_service import clear_routine_cache


@pytest.fixture(autouse=True)
def _reset_caches(monkeypatch):
    """Ensure deterministic offline fallback and clean caches per test."""
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    clear_aqi_cache()
    clear_routine_cache()
    yield
    clear_aqi_cache()
    clear_routine_cache()


def test_health_endpoint():
    with TestClient(app) as client:
        resp = client.get("/api/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["gemini_configured"] is False


def test_aqi_preset_new_delhi_and_bengaluru():
    with TestClient(app) as client:
        delhi = client.get("/api/aqi?city=New%20Delhi")
        blr = client.get("/api/aqi?city=Bengaluru")
    assert delhi.status_code == 200
    assert delhi.json()["aqi"] == 418
    assert delhi.json()["alert_level"] == "severe"
    assert len(delhi.json()["sensors"]) == 5

    assert blr.status_code == 200
    assert blr.json()["aqi"] == 112
    assert blr.json()["alert_level"] == "moderate"


def test_aqi_empty_city_validation_error():
    with TestClient(app) as client:
        resp = client.get("/api/aqi?city=")
    assert resp.status_code == 422


def test_routine_endpoint_fallback_and_validation():
    payload = {
        "city": "New Delhi, NCR",
        "aqi": 418,
        "pm25": 390.0,
        "family_profile": {
            "family_name": "The Sharma Family",
            "members_count": 4,
            "children_count": 1,
            "seniors_count": 1,
            "sensitivities": ["Asthma", "Child"],
            "commute_mode": "Metro + Shared EV",
            "child_name": "Aarav (7yo)",
        },
    }
    with TestClient(app) as client:
        resp = client.post("/api/routine", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert data["source"] == "fallback"
    assert len(data["routines"]) == 4
    assert len(data["hacks"]) == 3
    assert len(data["swaps"]) == 3


def test_routine_invalid_members_count_rejected():
    payload = {
        "city": "New Delhi, NCR",
        "aqi": 418,
        "pm25": 390.0,
        "family_profile": {"members_count": 0},
    }
    with TestClient(app) as client:
        resp = client.post("/api/routine", json=payload)
    assert resp.status_code == 422


def test_chat_and_impact_explain_fallback():
    profile = {
        "family_name": "The Sharma Family",
        "members_count": 4,
        "children_count": 1,
        "seniors_count": 1,
        "sensitivities": ["Asthma"],
        "commute_mode": "Metro + Shared EV",
        "child_name": "Aarav (7yo)",
    }
    with TestClient(app) as client:
        chat_resp = client.post(
            "/api/chat",
            json={
                "message": "Generate Cleanest Commute Route",
                "city": "New Delhi, NCR",
                "aqi": 418,
                "pm25": 390.0,
                "family_profile": profile,
                "history": [],
            },
        )
        explain_resp = client.post(
            "/api/impact-explain",
            json={
                "city": "New Delhi, NCR",
                "aqi": 418,
                "active_routines": ["Indoor Routine Only"],
                "total_co2_kg": 0.8,
                "total_pm25_pct": 24,
                "total_eco_points": 35,
                "family_profile": profile,
            },
        )
        empty_explain = client.post(
            "/api/impact-explain",
            json={
                "city": "New Delhi, NCR",
                "aqi": 418,
                "active_routines": [],
                "total_co2_kg": 0.0,
                "total_pm25_pct": 0,
                "total_eco_points": 0,
                "family_profile": profile,
            },
        )

    assert chat_resp.status_code == 200
    assert chat_resp.json()["source"] == "fallback"
    assert "Metro + Shared EV" in chat_resp.json()["reply"]

    assert explain_resp.status_code == 200
    assert "24%" in explain_resp.json()["explanation"]

    assert empty_explain.status_code == 200
    assert "No low-emission habits" in empty_explain.json()["explanation"]
