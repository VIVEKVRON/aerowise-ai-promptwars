"""Air Quality Index (AQI) service integrating Open-Meteo and instant Demo Presets."""

from datetime import datetime, timezone
import time
from typing import Dict, List, Optional, Tuple
import httpx

from models import AqiResponse, SensorNode

CACHE_TTL_SECONDS = 600
_AQI_CACHE: Dict[Tuple[str, bool], Tuple[float, AqiResponse]] = {}


def clear_aqi_cache() -> None:
    """Clear the in-memory AQI TTL cache (used in tests and manual resets)."""
    _AQI_CACHE.clear()

PRESET_CITIES: Dict[str, dict] = {
    "new delhi": {
        "city": "New Delhi, NCR",
        "label": "New Delhi, NCR — AQI 418 (Severe Winter Smog Alert)",
        "aqi": 418,
        "pm25": 390.0,
        "pm10": 462.0,
        "status": "Severe Winter Smog",
        "alert_level": "severe",
        "standard_exposure_ug_m3": 85.0,
        "sensors": [
            {"id": "s1", "name": "Lodhi Colony Node", "aqi": 398, "pm25": 362.0, "kind": "sensor", "x": 24, "y": 38, "status": "Severe"},
            {"id": "s2", "name": "Connaught Place Sensor", "aqi": 426, "pm25": 401.0, "kind": "sensor", "x": 52, "y": 28, "status": "Severe"},
            {"id": "s3", "name": "Hauz Khas EV Hub", "aqi": 342, "pm25": 298.0, "kind": "ev_shuttle", "x": 38, "y": 68, "status": "EV Shuttle Active"},
            {"id": "s4", "name": "Indraprastha Park Node", "aqi": 310, "pm25": 265.0, "kind": "sensor", "x": 74, "y": 48, "status": "Very Poor"},
            {"id": "s5", "name": "Nehru Place EV Stop", "aqi": 355, "pm25": 312.0, "kind": "ev_shuttle", "x": 66, "y": 76, "status": "EV Shuttle Active"},
        ],
    },
    "bengaluru": {
        "city": "Bengaluru",
        "label": "Bengaluru — AQI 112 (Moderate Urban Haze)",
        "aqi": 112,
        "pm25": 41.5,
        "pm10": 78.0,
        "status": "Moderate",
        "alert_level": "moderate",
        "standard_exposure_ug_m3": 36.0,
        "sensors": [
            {"id": "s1", "name": "Indiranagar Green Node", "aqi": 96, "pm25": 34.0, "kind": "sensor", "x": 28, "y": 35, "status": "Satisfactory"},
            {"id": "s2", "name": "Silk Board Junction", "aqi": 148, "pm25": 58.0, "kind": "sensor", "x": 56, "y": 66, "status": "Moderate"},
            {"id": "s3", "name": "MG Road EV Shuttle", "aqi": 104, "pm25": 38.0, "kind": "ev_shuttle", "x": 45, "y": 32, "status": "EV Shuttle Active"},
            {"id": "s4", "name": "Cubbon Park Canopy", "aqi": 82, "pm25": 27.0, "kind": "sensor", "x": 32, "y": 54, "status": "Satisfactory"},
            {"id": "s5", "name": "Whitefield EV Loop", "aqi": 118, "pm25": 44.0, "kind": "ev_shuttle", "x": 76, "y": 42, "status": "EV Shuttle Active"},
        ],
    },
    "mumbai": {
        "city": "Mumbai",
        "label": "Mumbai — AQI 186 (Poor Coastal Inversion)",
        "aqi": 186,
        "pm25": 98.0,
        "pm10": 154.0,
        "status": "Poor",
        "alert_level": "poor",
        "standard_exposure_ug_m3": 54.0,
        "sensors": [
            {"id": "s1", "name": "Bandra Kurla Sensor", "aqi": 194, "pm25": 104.0, "kind": "sensor", "x": 34, "y": 44, "status": "Poor"},
            {"id": "s2", "name": "Worli Seaface Node", "aqi": 142, "pm25": 68.0, "kind": "sensor", "x": 22, "y": 64, "status": "Moderate"},
            {"id": "s3", "name": "Dadar EV Feeder", "aqi": 176, "pm25": 92.0, "kind": "ev_shuttle", "x": 48, "y": 52, "status": "EV Shuttle Active"},
            {"id": "s4", "name": "Powai Lake Node", "aqi": 158, "pm25": 79.0, "kind": "sensor", "x": 68, "y": 28, "status": "Moderate"},
            {"id": "s5", "name": "Andheri Metro EV Stop", "aqi": 202, "pm25": 112.0, "kind": "ev_shuttle", "x": 62, "y": 70, "status": "EV Shuttle Active"},
        ],
    },
}


def _classify_aqi(aqi: int) -> tuple[str, str]:
    if aqi >= 300:
        return "Severe Winter Smog", "severe"
    if aqi >= 150:
        return "Poor", "poor"
    return "Moderate", "moderate"


def _build_dynamic_sensors(city_name: str, base_aqi: int, base_pm25: float) -> List[SensorNode]:
    offsets = [
        ("s1", f"{city_name} Central Node", -14, 0.92, "sensor", 26, 38),
        ("s2", f"{city_name} Transit Corridor", 18, 1.08, "sensor", 54, 30),
        ("s3", "Shared EV Feeder Stop", -22, 0.85, "ev_shuttle", 40, 68),
        ("s4", "Green Belt Sensor", -30, 0.78, "sensor", 75, 45),
        ("s5", "Metro Park & Ride EV", -10, 0.90, "ev_shuttle", 66, 76),
    ]
    nodes: List[SensorNode] = []
    for sid, name, delta, pm_factor, kind, x, y in offsets:
        node_aqi = max(25, base_aqi + delta)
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


def _match_preset(city_query: str) -> dict | None:
    normalized = city_query.strip().lower()
    for key, preset in PRESET_CITIES.items():
        if key in normalized or normalized in key or (key == "new delhi" and "delhi" in normalized):
            return preset
    return None


async def fetch_aqi_for_city(
    city: str,
    live: bool = False,
    client: Optional[httpx.AsyncClient] = None,
) -> AqiResponse:
    """Fetch AQI data for a city from Open-Meteo or instant presets, cached for 10 minutes."""
    cache_key = (city.strip().lower(), live)
    now_mono = time.monotonic()
    cached = _AQI_CACHE.get(cache_key)
    if cached and (now_mono - cached[0]) < CACHE_TTL_SECONDS:
        return cached[1]

    now_iso = datetime.now(timezone.utc).isoformat()
    preset = _match_preset(city)

    if preset and not live:
        resp = AqiResponse(
            city=preset["city"],
            label=preset["label"],
            aqi=preset["aqi"],
            pm25=preset["pm25"],
            pm10=preset["pm10"],
            status=preset["status"],
            alert_level=preset["alert_level"],
            source="preset",
            updated_at=now_iso,
            standard_exposure_ug_m3=preset["standard_exposure_ug_m3"],
            sensors=[SensorNode(**s) for s in preset["sensors"]],
        )
        _AQI_CACHE[cache_key] = (now_mono, resp)
        return resp

    search_name = preset["city"].split(",")[0] if preset else city.strip()
    try:
        owns_client = client is None
        http = client or httpx.AsyncClient(timeout=6.0)
        try:
            geo_resp = await http.get(
                "https://geocoding-api.open-meteo.com/v1/search",
                params={"name": search_name, "count": 1, "language": "en", "format": "json"},
            )
            geo_resp.raise_for_status()
            geo_data = geo_resp.json()
            results = geo_data.get("results") or []
            if not results:
                raise ValueError("City not found in Open-Meteo geocoding")

            place = results[0]
            lat = place["latitude"]
            lon = place["longitude"]
            resolved_name = place.get("name", search_name)

            aq_resp = await http.get(
                "https://air-quality-api.open-meteo.com/v1/air-quality",
                params={
                    "latitude": lat,
                    "longitude": lon,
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

            resp = AqiResponse(
                city=resolved_name,
                label=f"{resolved_name} — AQI {aqi} ({status})",
                aqi=aqi,
                pm25=pm25,
                pm10=pm10,
                status=status,
                alert_level=alert_level,
                source="open-meteo",
                updated_at=now_iso,
                standard_exposure_ug_m3=standard_exposure,
                sensors=_build_dynamic_sensors(resolved_name, aqi, pm25),
            )
            _AQI_CACHE[cache_key] = (now_mono, resp)
            return resp
        finally:
            if owns_client:
                await http.aclose()
    except Exception:
        if preset:
            resp = AqiResponse(
                city=preset["city"],
                label=preset["label"],
                aqi=preset["aqi"],
                pm25=preset["pm25"],
                pm10=preset["pm10"],
                status=preset["status"],
                alert_level=preset["alert_level"],
                source="preset",
                updated_at=now_iso,
                standard_exposure_ug_m3=preset["standard_exposure_ug_m3"],
                sensors=[SensorNode(**s) for s in preset["sensors"]],
            )
            _AQI_CACHE[cache_key] = (now_mono, resp)
            return resp
        fallback_aqi = 156
        fallback_pm25 = 68.4
        status, alert_level = _classify_aqi(fallback_aqi)
        resp = AqiResponse(
            city=search_name or "Urban Zone",
            label=f"{search_name or 'Urban Zone'} — AQI {fallback_aqi} ({status})",
            aqi=fallback_aqi,
            pm25=fallback_pm25,
            pm10=118.0,
            status=status,
            alert_level=alert_level,
            source="preset",
            updated_at=now_iso,
            standard_exposure_ug_m3=48.0,
            sensors=_build_dynamic_sensors(search_name or "Urban Zone", fallback_aqi, fallback_pm25),
        )
        _AQI_CACHE[cache_key] = (now_mono, resp)
        return resp
