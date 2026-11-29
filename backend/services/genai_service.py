"""GenAI service powered by Google Gemini with TTL caching and deterministic fallbacks."""

import json
import os
import time
from typing import Dict, List, Tuple
from google import genai
from google.genai import types

ROUTINE_CACHE_TTL_SECONDS = 600
_ROUTINE_CACHE: Dict[Tuple[str, int, Tuple[str, ...], str], Tuple[float, "RoutineResponse"]] = {}


def clear_routine_cache() -> None:
    """Clear the in-memory routine TTL cache (used in tests)."""
    _ROUTINE_CACHE.clear()

from models import (
    ChatRequest,
    ChatResponse,
    FamilyProfile,
    ImpactExplainRequest,
    ImpactExplainResponse,
    IndoorHack,
    LifestyleSwap,
    RoutineItem,
    RoutineRequest,
    RoutineResponse,
)

MODEL_CANDIDATES = [
    "gemini-3.6-flash",
    "gemini-3.5-flash",
    "gemini-3.1-flash-lite",
    "gemini-3.8-flash",
]


def _get_client() -> genai.Client | None:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key or api_key == "your_gemini_api_key_here":
        return None
    try:
        return genai.Client(api_key=api_key, http_options=types.HttpOptions(timeout=20000))
    except Exception:
        return None


def _generate_with_fallback(
    client: genai.Client,
    contents: str,
    config: types.GenerateContentConfig,
):
    last_err: Exception | None = None
    for model_name in MODEL_CANDIDATES:
        try:
            return client.models.generate_content(
                model=model_name,
                contents=contents,
                config=config,
            )
        except Exception as exc:
            last_err = exc
            continue
    if last_err:
        raise last_err
    raise RuntimeError("No Gemini models available")


def is_gemini_configured() -> bool:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    return bool(api_key and api_key != "your_gemini_api_key_here")


def _default_hacks() -> List[IndoorHack]:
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
                "Turn on the kitchen exhaust hood 5 minutes before cooking and keep it on 10 minutes after.",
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
                "Maintain indoor relative humidity between 40% and 45% to help airborne particulates settle.",
                "Wipe plant leaves weekly with a damp cloth so dust does not block stomata.",
            ],
        ),
    ]


def _default_swaps(profile: FamilyProfile) -> List[LifestyleSwap]:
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


def _fallback_routine(req: RoutineRequest) -> RoutineResponse:
    p = req.family_profile
    severe = req.aqi >= 250
    briefing = (
        f"Good morning! Today's air in {req.city} is { 'severe' if severe else 'elevated' } "
        f"(AQI {req.aqi}, PM2.5: {req.pm25:.0f} µg/m³).\n\n"
        f"I have tailored {p.family_name}'s routine:\n"
        f"- Keep {p.child_name} indoors; {'skip outdoor recess' if severe else 'limit strenuous outdoor play'}.\n"
        f"- Commute via {p.commute_mode} rather than solo petrol driving.\n"
        f"- Run DIY Box-Fan HEPA hack in living room (30 mins).\n"
        f"- Peak window for rapid kitchen exhaust: 1:30 PM."
    )
    routines = [
        RoutineItem(
            id="morning",
            time="07:00 AM",
            slot_label="Morning",
            title="Indoor Routine Only • HEPA Air Purifier ON • Skip morning outdoor jog"
            if severe
            else "Filtered Indoor Mobility • Delay outdoor jog until 11 AM",
            subtitle="-85% PM2.5 exposure" if severe else "-62% PM2.5 exposure",
            icon="home",
            enabled=True,
            co2_kg=0.8,
            pm25_reduction_pct=24,
            eco_points=35,
            exposure_ug_m3=18.0 if severe else 12.0,
        ),
        RoutineItem(
            id="commute",
            time="08:30 AM",
            slot_label="Commute",
            title=p.commute_mode or "Metro + Shared EV Shuttle",
            subtitle="Avoided 4.8 kg CO₂ • Clearest underground air route",
            icon="train",
            enabled=True,
            co2_kg=4.8,
            pm25_reduction_pct=26,
            eco_points=45,
            exposure_ug_m3=22.0 if severe else 14.0,
        ),
        RoutineItem(
            id="midday",
            time="12:30 PM",
            slot_label="Midday",
            title="Micro-Ventilation Window",
            subtitle="(1:00 PM - 1:20 PM) • Avoid peak afternoon outdoor haze",
            icon="wind",
            enabled=True,
            co2_kg=0.5,
            pm25_reduction_pct=14,
            eco_points=30,
            exposure_ug_m3=24.0 if severe else 15.0,
        ),
        RoutineItem(
            id="evening",
            time="06:30 PM",
            slot_label="Evening",
            title="Community Indoor Carpool & Co-delivery",
            subtitle="Eliminates 2 extra neighbourhood trips • +30 Eco Points",
            icon="car",
            enabled=True,
            co2_kg=0.7,
            pm25_reduction_pct=10,
            eco_points=30,
            exposure_ug_m3=21.0 if severe else 14.0,
        ),
    ]
    return RoutineResponse(
        briefing=briefing,
        routines=routines,
        hacks=_default_hacks(),
        swaps=_default_swaps(p),
        source="fallback",
    )


async def generate_routine(req: RoutineRequest) -> RoutineResponse:
    """Generate or return cached 4-slot daily routine, hacks, and swaps for the household."""
    cache_key = (
        req.city.strip().lower(),
        req.aqi,
        tuple(sorted(s.lower() for s in req.family_profile.sensitivities)),
        req.family_profile.commute_mode.strip().lower(),
    )
    now_mono = time.monotonic()
    cached = _ROUTINE_CACHE.get(cache_key)
    if cached and (now_mono - cached[0]) < ROUTINE_CACHE_TTL_SECONDS:
        return cached[1]

    client = _get_client()
    if not client:
        resp = _fallback_routine(req)
        _ROUTINE_CACHE[cache_key] = (now_mono, resp)
        return resp

    prompt = (
        f"You are AeroWise AI, an urban air quality assistant. "
        f"Generate a tailored daily smog-defense plan for {req.family_profile.family_name} "
        f"({req.family_profile.members_count} members, {req.family_profile.children_count} children, "
        f"{req.family_profile.seniors_count} seniors, sensitivities: {', '.join(req.family_profile.sensitivities)}, "
        f"preferred commute: {req.family_profile.commute_mode}, child: {req.family_profile.child_name}) "
        f"in {req.city} where AQI is {req.aqi} and PM2.5 is {req.pm25} µg/m³.\n"
        f"Return a JSON object matching the schema with:\n"
        f"- briefing: concise 4-bullet morning briefing\n"
        f"- routines: exactly 4 items for 07:00 AM (Morning), 08:30 AM (Commute), 12:30 PM (Midday), 06:30 PM (Evening) "
        f"with realistic co2_kg (0.4-5.2), pm25_reduction_pct (8-28), eco_points (25-50), and exposure_ug_m3 (12-30)\n"
        f"- hacks: 3 indoor air quality hacks\n"
        f"- swaps: 3 sustainable lifestyle swaps (Commute, Cooking, Deliveries)."
    )

    try:
        response = _generate_with_fallback(
            client,
            prompt,
            types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=RoutineResponse,
                temperature=0.4,
            ),
        )
        data = json.loads(response.text)
        data["source"] = "gemini"
        parsed = RoutineResponse(**data)
        if len(parsed.routines) != 4:
            resp = _fallback_routine(req)
            _ROUTINE_CACHE[cache_key] = (now_mono, resp)
            return resp
        _ROUTINE_CACHE[cache_key] = (now_mono, parsed)
        return parsed
    except Exception:
        resp = _fallback_routine(req)
        _ROUTINE_CACHE[cache_key] = (now_mono, resp)
        return resp


async def generate_chat_reply(req: ChatRequest) -> ChatResponse:
    client = _get_client()
    p = req.family_profile

    if not client:
        msg_lower = req.message.lower()
        if "commute" in msg_lower or "route" in msg_lower:
            reply = (
                f"**Cleanest Commute Route for {p.family_name} ({req.city}, AQI {req.aqi}):**\n"
                f"- Take the **{p.commute_mode}** corridor instead of surface arterial roads.\n"
                f"- Underground metro stations reduce PM2.5 inhalation by **~85%** vs. open traffic.\n"
                f"- Wear an N95/FFP2 mask for the 5-minute last-mile walk; saves **4.8 kg CO₂** today."
            )
        elif "ventilation" in msg_lower or "window" in msg_lower:
            reply = (
                f"**Optimal Indoor Ventilation Window ({req.city}, PM2.5 {req.pm25:.0f} µg/m³):**\n"
                f"- Open cross-ventilation briefly between **1:00 PM – 1:20 PM** when solar warming lifts the inversion layer.\n"
                f"- Keep windows sealed before 10:30 AM and after 5:00 PM to protect {p.child_name} and seniors.\n"
                f"- Run kitchen exhaust during midday cooking for 15 minutes."
            )
        elif "purifier" in msg_lower or "diy" in msg_lower or "hepa" in msg_lower:
            reply = (
                f"**DIY Box-Fan HEPA Purifier Guide (300 sq ft room):**\n"
                f"- Tape a **20x20 MERV-13 filter** to the intake side of a standard 20-inch box fan.\n"
                f"- Seal all edges with duct tape so air cannot bypass the filter media.\n"
                f"- Run on medium speed for **30 minutes** before bedtime to cut indoor PM2.5 by up to **90%**."
            )
        else:
            reply = (
                f"**AeroWise Guidance for {req.city} (AQI {req.aqi}):**\n"
                f"- Prioritize indoor activities for {p.child_name} and seniors ({', '.join(p.sensitivities)}).\n"
                f"- Use **{p.commute_mode}** and batch evening errands via neighborhood co-delivery.\n"
                f"- Maintain **45% indoor humidity** and run filtration during peak evening smog."
            )
        return ChatResponse(reply=reply, source="fallback")

    system_instruction = (
        f"You are AeroWise AI, a concise, practical urban air quality assistant. "
        f"Active context: City={req.city}, AQI={req.aqi}, PM2.5={req.pm25} µg/m³, "
        f"Family={p.family_name} ({p.members_count} members, {p.children_count} child, {p.seniors_count} senior, "
        f"sensitivities={', '.join(p.sensitivities)}, commute={p.commute_mode}). "
        f"Answer in 3-4 concise Markdown bullet points with concrete numbers and timings."
    )
    history_text = "\n".join(f"{t.role.upper()}: {t.content}" for t in req.history[-4:])
    full_prompt = f"{history_text}\nUSER: {req.message}".strip()

    try:
        response = _generate_with_fallback(
            client,
            full_prompt,
            types.GenerateContentConfig(
                system_instruction=system_instruction,
                temperature=0.5,
            ),
        )
        return ChatResponse(reply=response.text.strip(), source="gemini")
    except Exception:
        return ChatResponse(
            reply=(
                f"**AeroWise Offline Guidance ({req.city}, AQI {req.aqi}):**\n"
                f"- Stick to **{p.commute_mode}** and avoid peak roadside exposure.\n"
                f"- Ventilate indoors only between **1:00 PM – 1:20 PM**.\n"
                f"- Run your HEPA or DIY MERV-13 box fan for 30 minutes in shared rooms."
            ),
            source="fallback",
        )


async def explain_impact(req: ImpactExplainRequest) -> ImpactExplainResponse:
    client = _get_client()
    if not req.active_routines:
        return ImpactExplainResponse(
            explanation=(
                f"No low-emission habits are active yet for {req.family_profile.family_name}. "
                f"Toggle at least one routine in {req.city} to start cutting PM2.5 inhalation and CO₂ emissions."
            ),
            source="fallback",
        )

    fallback_text = (
        f"By shifting {', '.join(req.active_routines[:2])} and indoor timing in {req.city}, "
        f"{req.family_profile.family_name} reduced respiratory PM2.5 risk by {req.total_pm25_pct}% "
        f"and prevented {req.total_co2_kg:.1f} kg CO₂ emissions today."
    )

    if not client:
        return ImpactExplainResponse(explanation=fallback_text, source="fallback")

    prompt = (
        f"Write exactly 2 concise, encouraging sentences explaining why these active choices "
        f"({', '.join(req.active_routines)}) for {req.family_profile.family_name} in {req.city} (AQI {req.aqi}) "
        f"cut PM2.5 inhalation by {req.total_pm25_pct}% and saved {req.total_co2_kg:.1f} kg CO₂ today. "
        f"Mention respiratory protection for sensitivities ({', '.join(req.family_profile.sensitivities)})."
    )
    try:
        response = _generate_with_fallback(
            client,
            prompt,
            types.GenerateContentConfig(temperature=0.4),
        )
        return ImpactExplainResponse(explanation=response.text.strip(), source="gemini")
    except Exception:
        return ImpactExplainResponse(explanation=fallback_text, source="fallback")
