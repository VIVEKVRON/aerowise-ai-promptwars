"""Pydantic request and response schemas with strict input validation."""

from typing import Literal

from pydantic import BaseModel, Field, field_validator

ALLOWED_COMMUTE_MODES = {
    "Metro + Shared EV",
    "Electric Scooter",
    "Carpool EV",
    "Work From Home",
}


class FamilyProfile(BaseModel):
    """Household composition and respiratory sensitivity profile."""

    family_name: str = Field(default="The Sharma Family", min_length=1, max_length=80)
    members_count: int = Field(default=4, ge=1, le=12)
    children_count: int = Field(default=1, ge=0, le=8)
    seniors_count: int = Field(default=1, ge=0, le=8)
    sensitivities: list[str] = Field(
        default_factory=lambda: ["Asthma", "Child", "Senior"],
        max_length=8,
    )
    commute_mode: str = Field(default="Metro + Shared EV", min_length=2, max_length=60)
    child_name: str = Field(default="Aarav (7yo)", min_length=1, max_length=50)

    @field_validator("sensitivities")
    @classmethod
    def validate_sensitivities(cls, values: list[str]) -> list[str]:
        """Limit each sensitivity label length and strip surrounding whitespace."""
        cleaned = [v.strip() for v in values if v.strip()]
        for item in cleaned:
            if len(item) > 32:
                raise ValueError("Sensitivity label must be <= 32 characters.")
        return cleaned


class SensorNode(BaseModel):
    """Hyperlocal air quality sensor or shared EV shuttle node."""

    id: str = Field(min_length=1, max_length=32)
    name: str = Field(min_length=1, max_length=80)
    aqi: int = Field(ge=0, le=999)
    pm25: float = Field(ge=0.0, le=2000.0)
    kind: Literal["sensor", "ev_shuttle"]
    x: int = Field(ge=0, le=100)
    y: int = Field(ge=0, le=100)
    status: str = Field(min_length=1, max_length=40)


class AqiResponse(BaseModel):
    """Normalized air quality response for a city and its local sensor nodes."""

    city: str = Field(min_length=1, max_length=100)
    label: str = Field(min_length=1, max_length=160)
    aqi: int = Field(ge=0, le=999)
    pm25: float = Field(ge=0.0, le=2000.0)
    pm10: float = Field(ge=0.0, le=2000.0)
    status: str
    alert_level: Literal["moderate", "poor", "severe"]
    source: Literal["preset", "open-meteo"]
    updated_at: str
    standard_exposure_ug_m3: float = Field(ge=0.0, le=500.0)
    sensors: list[SensorNode]


class RoutineItem(BaseModel):
    """Single time-slotted daily routine action with quantitative impact weights."""

    id: str
    time: str
    slot_label: str
    title: str
    subtitle: str
    icon: Literal["home", "train", "wind", "car"]
    enabled: bool = True
    co2_kg: float = Field(ge=0.0, le=50.0)
    pm25_reduction_pct: int = Field(ge=0, le=100)
    eco_points: int = Field(ge=0, le=500)
    exposure_ug_m3: float = Field(ge=0.0, le=500.0)


class IndoorHack(BaseModel):
    """Actionable indoor air quality mitigation guide."""

    id: str
    title: str
    summary: str
    tag: str
    icon: Literal["fan", "cooking", "plant"]
    steps: list[str]


class LifestyleSwap(BaseModel):
    """Comparison between standard high-emission habit and AeroWise alternative."""

    id: str
    category: str
    standard_title: str
    standard_metrics: str
    aerowise_title: str
    aerowise_metrics: str


class RoutineRequest(BaseModel):
    """Request payload for generating tailored routines, hacks, and swaps."""

    city: str = Field(min_length=1, max_length=100)
    aqi: int = Field(ge=0, le=999)
    pm25: float = Field(ge=0.0, le=2000.0)
    family_profile: FamilyProfile


class RoutineResponse(BaseModel):
    """Structured daily plan response returned by Gemini or deterministic fallback."""

    briefing: str
    routines: list[RoutineItem]
    hacks: list[IndoorHack]
    swaps: list[LifestyleSwap]
    source: Literal["gemini", "fallback"]


class ChatTurn(BaseModel):
    """Single conversation turn included as chat context."""

    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=2000)


class ChatRequest(BaseModel):
    """Request payload for context-aware GenAI chat guidance."""

    message: str = Field(min_length=1, max_length=600)
    city: str = Field(min_length=1, max_length=100)
    aqi: int = Field(ge=0, le=999)
    pm25: float = Field(ge=0.0, le=2000.0)
    family_profile: FamilyProfile
    history: list[ChatTurn] = Field(default_factory=list, max_length=10)


class ChatResponse(BaseModel):
    """Markdown assistant response payload."""

    reply: str
    source: Literal["gemini", "fallback"]


class ImpactExplainRequest(BaseModel):
    """Request payload for summarizing respiratory & carbon impact of active habits."""

    city: str = Field(min_length=1, max_length=100)
    aqi: int = Field(ge=0, le=999)
    active_routines: list[str] = Field(default_factory=list, max_length=10)
    total_co2_kg: float = Field(ge=0.0, le=200.0)
    total_pm25_pct: int = Field(ge=0, le=100)
    total_eco_points: int = Field(ge=0, le=2000)
    family_profile: FamilyProfile


class ImpactExplainResponse(BaseModel):
    """Two-sentence personalized impact explanation."""

    explanation: str
    source: Literal["gemini", "fallback"]
