from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class FamilyProfile(BaseModel):
    family_name: str = "The Sharma Family"
    members_count: int = Field(default=4, ge=1, le=12)
    children_count: int = Field(default=1, ge=0, le=8)
    seniors_count: int = Field(default=1, ge=0, le=8)
    sensitivities: List[str] = Field(default_factory=lambda: ["Asthma", "Child", "Senior"])
    commute_mode: str = "Metro + Shared EV"
    child_name: str = "Aarav (7yo)"


class SensorNode(BaseModel):
    id: str
    name: str
    aqi: int
    pm25: float
    kind: Literal["sensor", "ev_shuttle"]
    x: int
    y: int
    status: str


class AqiResponse(BaseModel):
    city: str
    label: str
    aqi: int
    pm25: float
    pm10: float
    status: str
    alert_level: Literal["moderate", "poor", "severe"]
    source: Literal["preset", "open-meteo"]
    updated_at: str
    standard_exposure_ug_m3: float
    sensors: List[SensorNode]


class RoutineItem(BaseModel):
    id: str
    time: str
    slot_label: str
    title: str
    subtitle: str
    icon: Literal["home", "train", "wind", "car"]
    enabled: bool = True
    co2_kg: float
    pm25_reduction_pct: int
    eco_points: int
    exposure_ug_m3: float


class IndoorHack(BaseModel):
    id: str
    title: str
    summary: str
    tag: str
    icon: Literal["fan", "cooking", "plant"]
    steps: List[str]


class LifestyleSwap(BaseModel):
    id: str
    category: str
    standard_title: str
    standard_metrics: str
    aerowise_title: str
    aerowise_metrics: str


class RoutineRequest(BaseModel):
    city: str
    aqi: int
    pm25: float
    family_profile: FamilyProfile


class RoutineResponse(BaseModel):
    briefing: str
    routines: List[RoutineItem]
    hacks: List[IndoorHack]
    swaps: List[LifestyleSwap]
    source: Literal["gemini", "fallback"]


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    message: str
    city: str
    aqi: int
    pm25: float
    family_profile: FamilyProfile
    history: List[ChatTurn] = Field(default_factory=list)


class ChatResponse(BaseModel):
    reply: str
    source: Literal["gemini", "fallback"]


class ImpactExplainRequest(BaseModel):
    city: str
    aqi: int
    active_routines: List[str]
    total_co2_kg: float
    total_pm25_pct: int
    total_eco_points: int
    family_profile: FamilyProfile


class ImpactExplainResponse(BaseModel):
    explanation: str
    source: Literal["gemini", "fallback"]
