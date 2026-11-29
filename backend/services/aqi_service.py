"""Air Quality Index (AQI) service integrating Open-Meteo and instant Demo Presets."""

import time
from datetime import UTC, datetime
from typing import Literal

import httpx

from core.config import settings
from core.logging import get_logger
from core.presets import (
    OPEN_METEO_AIR_QUALITY_URL,
    OPEN_METEO_GEOCODE_URL,
    POOR_AQI_THRESHOLD,
    PRESET_CITIES,
    SEVERE_AQI_THRESHOLD,
    CityPreset,
)
from models import AqiResponse, SensorNode

logger = get_logger("aerowise.aqi")
_AQI_CACHE: dict[tuple[str, bool], tuple[float, AqiResponse]] = {}


def clear_aqi_cache() -> None:
    """Clear the in-memory AQI TTL cache."""
    _AQI_CACHE.clear()


def _classify_aqi(aqi: int) -> tuple[str, Literal["moderate", "poor", "severe"]]:
    """Classify numeric US AQI into human status and severity alert tier."""
    if aqi >= SEVERE_AQI_THRESHOLD:
        return "Severe Winter Smog", "severe"
    if aqi >= POOR_AQI_THRESHOLD:
        return "Poor", "poor"
    return "Moderate", "moderate"


def _build_dynamic_sensors(city_name: str, base_aqi: int, base_pm25: float) -> list[SensorNode]:
    """Synthesize hyperlocal AQI sensors and EV shuttle stops around a city reading."""
    offsets: list[tuple[str, str, int, float, Literal["sensor", "ev_shuttle"], int, int]] = [
        ("s1", f"{city_name} Central Node", -14, 0.92, "sensor", 26, 38),
        ("s2", f"{city_name} Transit Corridor", 18, 1.08, "sensor", 54, 30),
        ("s3", "Shared EV Feeder Stop", -22, 0.85, "ev_shuttle", 40, 68),
        ("s4", "Green Belt Sensor", -30, 0.78, "sensor", 75, 45),
        ("s5", "Metro Park & Ride EV", -10, 0.90, "ev_shuttle", 66, 76),
    ]
    nodes: list[SensorNode] = []
    for sid, name, delta, pm_factor, kind, x, y in offsets:
        node_aqi = max(25, min(999, base_aqi + delta))
        node_pm25 = round(max(8.0, base_pm25 * pm_factor), 1)
        status, _ = _classify_aqi(node_aqi)
        nodes.append(
            SensorNode(
                id=sid,
                name=name,
                aqi=node_aqi,
                pm25=node_pm25,
                kind=kind,
                x=x,
                y=y,
                status="EV Shuttle Active" if kind == "ev_shuttle" else status,
            )
        )
    return nodes


def _match_preset(city_query: str) -> CityPreset | None:
    """Match a city query string against built-in demo presets."""
    normalized = city_query.strip().lower()
    for key, preset in PRESET_CITIES.items():
        if key in normalized or normalized in key or (key == "new delhi" and "delhi" in normalized):
            return preset
    return None


def _preset_to_response(preset: CityPreset, updated_at: str) -> AqiResponse:
    """Convert an immutable CityPreset dictionary into a validated AqiResponse."""
    alert_level: Literal["moderate", "poor", "severe"] = (
        "severe"
        if preset["alert_level"] == "severe"
        else "poor"
        if preset["alert_level"] == "poor"
        else "moderate"
    )
    sensors: list[SensorNode] = []
    for s in preset["sensors"]:
        kind: Literal["sensor", "ev_shuttle"] = (
            "ev_shuttle" if s["kind"] == "ev_shuttle" else "sensor"
        )
        sensors.append(
            SensorNode(
                id=s["id"],
                name=s["name"],
                aqi=s["aqi"],
                pm25=s["pm25"],
                kind=kind,
                x=s["x"],
                y=s["y"],
                status=s["status"],
            )
        )
    return AqiResponse(
        city=preset["city"],
        label=preset["label"],
        aqi=preset["aqi"],
        pm25=preset["pm25"],
        pm10=preset["pm10"],
        status=preset["status"],
        alert_level=alert_level,
        source="preset",
        updated_at=updated_at,
        standard_exposure_ug_m3=preset["standard_exposure_ug_m3"],
        sensors=sensors,
    )


async def _query_open_meteo(
    http: httpx.AsyncClient,
    search_name: str,
    preset: CityPreset | None,
    updated_at: str,
) -> AqiResponse:
    """Resolve city coordinates and fetch live PM2.5/PM10/US-AQI from Open-Meteo."""
    geo_resp = await http.get(
        OPEN_METEO_GEOCODE_URL,
        params={"name": search_name, "count": 1, "language": "en", "format": "json"},
    )
    geo_resp.raise_for_status()
    results = geo_resp.json().get("results") or []
    if not results:
        raise ValueError(f"City '{search_name}' not found in Open-Meteo geocoding")

    place = results[0]
    resolved_name = str(place.get("name", search_name))
    aq_resp = await http.get(
        OPEN_METEO_AIR_QUALITY_URL,
        params={
            "latitude": place["latitude"],
            "longitude": place["longitude"],
            "current": "pm2_5,pm10,us_aqi",
        },
    )
    aq_resp.raise_for_status()
    current = aq_resp.json().get("current") or {}

    pm25 = round(float(current.get("pm2_5") or (preset["pm25"] if preset else 48.0)), 1)
    pm10 = round(float(current.get("pm10") or (preset["pm10"] if preset else 82.0)), 1)
    aqi = int(current.get("us_aqi") or (preset["aqi"] if preset else 125))
    status, alert_level = _classify_aqi(aqi)
    standard_exposure = round(max(22.0, min(95.0, pm25 * 0.28 + 18.0)), 1)

    return AqiResponse(
        city=resolved_name,
        label=f"{resolved_name} — AQI {aqi} ({status})",
        aqi=aqi,
        pm25=pm25,
        pm10=pm10,
        status=status,
        alert_level=alert_level,
        source="open-meteo",
        updated_at=updated_at,
        standard_exposure_ug_m3=standard_exposure,
        sensors=_build_dynamic_sensors(resolved_name, aqi, pm25),
    )


async def fetch_aqi_for_city(
    city: str,
    live: bool = False,
    client: httpx.AsyncClient | None = None,
) -> AqiResponse:
    """Fetch AQI data for a city from Open-Meteo or instant presets with 10-minute TTL cache."""
    cache_key = (city.strip().lower(), live)
    now_mono = time.monotonic()
    cached = _AQI_CACHE.get(cache_key)
    if cached and (now_mono - cached[0]) < settings.aqi_cache_ttl_seconds:
        return cached[1]

    now_iso = datetime.now(UTC).isoformat()
    preset = _match_preset(city)

    if preset and not live:
        resp = _preset_to_response(preset, now_iso)
        _AQI_CACHE[cache_key] = (now_mono, resp)
        return resp

    search_name = preset["city"].split(",")[0] if preset else city.strip()
    owns_client = client is None
    http = client or httpx.AsyncClient(timeout=settings.http_timeout_seconds)
    try:
        resp = await _query_open_meteo(http, search_name, preset, now_iso)
        _AQI_CACHE[cache_key] = (now_mono, resp)
        return resp
    except Exception as exc:
        logger.warning("Open-Meteo fallback triggered for '%s': %s", city, exc)
        if preset:
            resp = _preset_to_response(preset, now_iso)
        else:
            fallback_aqi = 156
            fallback_pm25 = 68.4
            status, alert_level = _classify_aqi(fallback_aqi)
            label_city = search_name or "Urban Zone"
            resp = AqiResponse(
                city=label_city,
                label=f"{label_city} — AQI {fallback_aqi} ({status})",
                aqi=fallback_aqi,
                pm25=fallback_pm25,
                pm10=118.0,
                status=status,
                alert_level=alert_level,
                source="preset",
                updated_at=now_iso,
                standard_exposure_ug_m3=48.0,
                sensors=_build_dynamic_sensors(label_city, fallback_aqi, fallback_pm25),
            )
        _AQI_CACHE[cache_key] = (now_mono, resp)
        return resp
    finally:
        if owns_client:
            await http.aclose()
