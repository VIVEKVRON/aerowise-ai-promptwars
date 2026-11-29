"""Immutable preset data and default domain constants for AeroWise AI."""

from typing import TypedDict

from models import FamilyProfile, IndoorHack, LifestyleSwap


class SensorPreset(TypedDict):
    """Typed structure for a neighborhood AQI or EV shuttle node."""

    id: str
    name: str
    aqi: int
    pm25: float
    kind: str
    x: int
    y: int
    status: str


class CityPreset(TypedDict):
    """Typed structure for an instant demo city AQI preset."""

    city: str
    label: str
    aqi: int
    pm25: float
    pm10: float
    status: str
    alert_level: str
    standard_exposure_ug_m3: float
    sensors: list[SensorPreset]


OPEN_METEO_GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"
OPEN_METEO_AIR_QUALITY_URL = "https://air-quality-api.open-meteo.com/v1/air-quality"

SEVERE_AQI_THRESHOLD = 300
POOR_AQI_THRESHOLD = 150

PRESET_CITIES: dict[str, CityPreset] = {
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
            {
                "id": "s1",
                "name": "Lodhi Colony Node",
                "aqi": 398,
                "pm25": 362.0,
                "kind": "sensor",
                "x": 24,
                "y": 38,
                "status": "Severe",
            },
            {
                "id": "s2",
                "name": "Connaught Place Sensor",
                "aqi": 426,
                "pm25": 401.0,
                "kind": "sensor",
                "x": 52,
                "y": 28,
                "status": "Severe",
            },
            {
                "id": "s3",
                "name": "Hauz Khas EV Hub",
                "aqi": 342,
                "pm25": 298.0,
                "kind": "ev_shuttle",
                "x": 38,
                "y": 68,
                "status": "EV Shuttle Active",
            },
            {
                "id": "s4",
                "name": "Indraprastha Park Node",
                "aqi": 310,
                "pm25": 265.0,
                "kind": "sensor",
                "x": 74,
                "y": 48,
                "status": "Very Poor",
            },
            {
                "id": "s5",
                "name": "Nehru Place EV Stop",
                "aqi": 355,
                "pm25": 312.0,
                "kind": "ev_shuttle",
                "x": 66,
                "y": 76,
                "status": "EV Shuttle Active",
            },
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
            {
                "id": "s1",
                "name": "Indiranagar Green Node",
                "aqi": 96,
                "pm25": 34.0,
                "kind": "sensor",
                "x": 28,
                "y": 35,
                "status": "Satisfactory",
            },
            {
                "id": "s2",
                "name": "Silk Board Junction",
                "aqi": 148,
                "pm25": 58.0,
                "kind": "sensor",
                "x": 56,
                "y": 66,
                "status": "Moderate",
            },
            {
                "id": "s3",
                "name": "MG Road EV Shuttle",
                "aqi": 104,
                "pm25": 38.0,
                "kind": "ev_shuttle",
                "x": 45,
                "y": 32,
                "status": "EV Shuttle Active",
            },
            {
                "id": "s4",
                "name": "Cubbon Park Canopy",
                "aqi": 82,
                "pm25": 27.0,
                "kind": "sensor",
                "x": 32,
                "y": 54,
                "status": "Satisfactory",
            },
            {
                "id": "s5",
                "name": "Whitefield EV Loop",
                "aqi": 118,
                "pm25": 44.0,
                "kind": "ev_shuttle",
                "x": 76,
                "y": 42,
                "status": "EV Shuttle Active",
            },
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
            {
                "id": "s1",
                "name": "Bandra Kurla Sensor",
                "aqi": 194,
                "pm25": 104.0,
                "kind": "sensor",
                "x": 34,
                "y": 44,
                "status": "Poor",
            },
            {
                "id": "s2",
                "name": "Worli Seaface Node",
                "aqi": 142,
                "pm25": 68.0,
                "kind": "sensor",
                "x": 22,
                "y": 64,
                "status": "Moderate",
            },
            {
                "id": "s3",
                "name": "Dadar EV Feeder",
                "aqi": 176,
                "pm25": 92.0,
                "kind": "ev_shuttle",
                "x": 48,
                "y": 52,
                "status": "EV Shuttle Active",
            },
            {
                "id": "s4",
                "name": "Powai Lake Node",
                "aqi": 158,
                "pm25": 79.0,
                "kind": "sensor",
                "x": 68,
                "y": 28,
                "status": "Moderate",
            },
            {
                "id": "s5",
                "name": "Andheri Metro EV Stop",
                "aqi": 202,
                "pm25": 112.0,
                "kind": "ev_shuttle",
                "x": 62,
                "y": 70,
                "status": "EV Shuttle Active",
            },
        ],
    },
}


def default_hacks() -> list[IndoorHack]:
    """Return the three core indoor air quality mitigation hacks."""
    return [
        IndoorHack(
            id="hack-hepa",
            title="DIY Box-Fan HEPA Hack",
            summary="Mini diagram Fan + MERV 13 Filter • Cleans 300 sq ft, 90% PM2.5 reduction",
            tag="90% PM2.5 Cut",
            icon="fan",
            steps=[
                "Obtain a 20-inch box fan and a MERV-13 pleated furnace filter (20x20x1 in).",
                "Align the filter's airflow arrow toward the back intake of the box fan.",
                "Seal all four edges tightly to the fan housing with duct tape so no air bypasses.",
                "Run on medium speed in the living room or child's bedroom for 30-45 minutes.",
            ],
        ),
        IndoorHack(
            id="hack-kitchen",
            title="Kitchen Smog Mitigation",
            summary="Use induction cooktop & run chimney exhaust at 1:30 PM for 15 mins",
            tag="Low Indoor NO₂",
            icon="cooking",
            steps=[
                "Prefer induction or electric kettle over open LPG flame during severe smog days.",
                (
                    "Turn on the kitchen exhaust hood 5 minutes before cooking and keep it on "
                    "10 minutes after."
                ),
                "Batch-cook during the 1:00 PM - 1:30 PM midday thermal mixing window.",
            ],
        ),
        IndoorHack(
            id="hack-biofilter",
            title="Natural Air Bio-Filter",
            summary="Snake plant & Areca placement + smart humidity control at 45%",
            tag="45% RH Target",
            icon="plant",
            steps=[
                "Place 2-3 Areca palms in the living area and Snake plants in bedrooms.",
                (
                    "Maintain indoor relative humidity between 40% and 45% to help airborne "
                    "particulates settle."
                ),
                "Wipe plant leaves weekly with a damp cloth so dust does not block stomata.",
            ],
        ),
    ]


def default_swaps(profile: FamilyProfile) -> list[LifestyleSwap]:
    """Return sustainable lifestyle swap comparisons tailored to household commute."""
    return [
        LifestyleSwap(
            id="swap-commute",
            category="Commute",
            standard_title="Solo Petrol Car Commute",
            standard_metrics="15.2 kg CO₂, High Exposure",
            aerowise_title=profile.commute_mode or "Metro + Shared EV",
            aerowise_metrics="1.8 kg CO₂, -85% PM2.5 Inhalation",
        ),
        LifestyleSwap(
            id="swap-cooking",
            category="Cooking",
            standard_title="Peak-Hour Gas Stove Frying",
            standard_metrics="4.1 kg CO₂, +180 µg/m³ Indoor Spike",
            aerowise_title="Induction + Midday Batch Prep",
            aerowise_metrics="0.9 kg CO₂, -78% Indoor PM2.5",
        ),
        LifestyleSwap(
            id="swap-delivery",
            category="Deliveries",
            standard_title="3x Separate Instant Bike Trips",
            standard_metrics="3.6 kg CO₂, High Curbside Exhaust",
            aerowise_title="Neighborhood Co-Delivery Slot",
            aerowise_metrics="0.4 kg CO₂, -88% Local Tailpipe Emissions",
        ),
    ]
