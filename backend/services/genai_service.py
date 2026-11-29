"""GenAI service powered by Google Gemini with TTL caching and deterministic fallbacks."""

import json
import time

from google import genai
from google.genai import types

from core.config import settings
from core.logging import get_logger
from core.presets import default_hacks, default_swaps
from models import (
    ChatRequest,
    ChatResponse,
    ImpactExplainRequest,
    ImpactExplainResponse,
    RoutineItem,
    RoutineRequest,
    RoutineResponse,
)

logger = get_logger("aerowise.genai")
_ROUTINE_CACHE: dict[tuple[str, int, tuple[str, ...], str], tuple[float, RoutineResponse]] = {}


def clear_routine_cache() -> None:
    """Clear the in-memory routine TTL cache."""
    _ROUTINE_CACHE.clear()


def is_gemini_configured() -> bool:
    """Return True if a valid Gemini API key is available."""
    return settings.gemini_configured


def _get_client() -> genai.Client | None:
    """Instantiate a configured Gemini SDK client or return None if key is absent."""
    if not settings.gemini_configured:
        return None
    try:
        return genai.Client(
            api_key=settings.gemini_api_key,
            http_options=types.HttpOptions(timeout=settings.gemini_timeout_ms),
        )
    except Exception as exc:
        logger.warning("Failed to initialize Gemini client: %s", exc)
        return None


def _generate_with_fallback(
    client: genai.Client,
    contents: str,
    config: types.GenerateContentConfig,
) -> str:
    """Attempt generation across ordered Gemini Flash model candidates."""
    last_err: Exception | None = None
    for model_name in settings.gemini_model_candidates:
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=contents,
                config=config,
            )
            if response.text:
                return response.text.strip()
        except Exception as exc:
            last_err = exc
            logger.debug("Gemini candidate %s unavailable: %s", model_name, exc)
    if last_err:
        raise last_err
    raise RuntimeError("No Gemini models returned a response")


def _fallback_routine(req: RoutineRequest) -> RoutineResponse:
    """Build deterministic household routine, hacks, and swaps when Gemini is offline."""
    p = req.family_profile
    severe = req.aqi >= 250
    briefing = (
        f"Good morning! Today's air in {req.city} is {'severe' if severe else 'elevated'} "
        f"(AQI {req.aqi}, PM2.5: {req.pm25:.0f} µg/m³).\n\n"
        f"I have tailored {p.family_name}'s routine:\n"
        f"- Keep {p.child_name} indoors; "
        f"{'skip outdoor recess' if severe else 'limit strenuous outdoor play'}.\n"
        f"- Commute via {p.commute_mode} rather than solo petrol driving.\n"
        f"- Run DIY Box-Fan HEPA hack in living room (30 mins).\n"
        f"- Peak window for rapid kitchen exhaust: 1:30 PM."
    )
    routines = [
        RoutineItem(
            id="morning",
            time="07:00 AM",
            slot_label="Morning",
            title=(
                "Indoor Routine Only • HEPA Air Purifier ON • Skip morning outdoor jog"
                if severe
                else "Filtered Indoor Mobility • Delay outdoor jog until 11 AM"
            ),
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
        hacks=default_hacks(),
        swaps=default_swaps(p),
        source="fallback",
    )


def _fallback_chat_reply(req: ChatRequest) -> ChatResponse:
    """Return intent-matched deterministic guidance when Gemini is unavailable."""
    p = req.family_profile
    msg_lower = req.message.lower()
    if "commute" in msg_lower or "route" in msg_lower:
        reply = (
            f"**Cleanest Commute Route for {p.family_name} ({req.city}, AQI {req.aqi}):**\n"
            f"- Take the **{p.commute_mode}** corridor instead of surface arterial roads.\n"
            "- Underground metro stations reduce PM2.5 inhalation by **~85%** vs. open traffic.\n"
            "- Wear an N95/FFP2 mask for the 5-minute last-mile walk; saves **4.8 kg CO₂** today."
        )
    elif "ventilation" in msg_lower or "window" in msg_lower:
        reply = (
            f"**Optimal Indoor Ventilation Window ({req.city}, PM2.5 {req.pm25:.0f} µg/m³):**\n"
            "- Open cross-ventilation briefly between **1:00 PM – 1:20 PM** when solar warming "
            "lifts the inversion layer.\n"
            f"- Keep windows sealed before 10:30 AM and after 5:00 PM to protect {p.child_name} "
            "and seniors.\n"
            "- Run kitchen exhaust during midday cooking for 15 minutes."
        )
    elif "purifier" in msg_lower or "diy" in msg_lower or "hepa" in msg_lower:
        reply = (
            "**DIY Box-Fan HEPA Purifier Guide (300 sq ft room):**\n"
            "- Tape a **20x20 MERV-13 filter** to the intake side of a standard 20-inch box fan.\n"
            "- Seal all edges with duct tape so air cannot bypass the filter media.\n"
            "- Run on medium speed for **30 minutes** before bedtime to cut indoor PM2.5 by "
            "up to **90%**."
        )
    else:
        reply = (
            f"**AeroWise Guidance for {req.city} (AQI {req.aqi}):**\n"
            f"- Prioritize indoor activities for {p.child_name} and seniors "
            f"({', '.join(p.sensitivities)}).\n"
            f"- Use **{p.commute_mode}** and batch evening errands via neighborhood co-delivery.\n"
            "- Maintain **45% indoor humidity** and run filtration during peak evening smog."
        )
    return ChatResponse(reply=reply, source="fallback")


async def generate_routine(req: RoutineRequest) -> RoutineResponse:
    """Generate or return cached 4-slot daily routine, hacks, and swaps for a household."""
    cache_key = (
        req.city.strip().lower(),
        req.aqi,
        tuple(sorted(s.lower() for s in req.family_profile.sensitivities)),
        req.family_profile.commute_mode.strip().lower(),
    )
    now_mono = time.monotonic()
    cached = _ROUTINE_CACHE.get(cache_key)
    if cached and (now_mono - cached[0]) < settings.routine_cache_ttl_seconds:
        return cached[1]

    client = _get_client()
    if not client:
        resp = _fallback_routine(req)
        _ROUTINE_CACHE[cache_key] = (now_mono, resp)
        return resp

    p = req.family_profile
    prompt = (
        f"You are AeroWise AI, an urban air quality assistant. "
        f"Generate a tailored daily smog-defense plan for {p.family_name} "
        f"({p.members_count} members, {p.children_count} children, {p.seniors_count} seniors, "
        f"sensitivities: {', '.join(p.sensitivities)}, commute: {p.commute_mode}, "
        f"child: {p.child_name}) in {req.city} (AQI {req.aqi}, PM2.5 {req.pm25} µg/m³).\n"
        "Return JSON matching the schema with: briefing (4 bullets), routines (exactly 4 items "
        "for 07:00 AM Morning, 08:30 AM Commute, 12:30 PM Midday, 06:30 PM Evening), "
        "hacks (3 indoor hacks), swaps (3 lifestyle swaps)."
    )

    try:
        raw_text = _generate_with_fallback(
            client,
            prompt,
            types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=RoutineResponse,
                temperature=0.4,
            ),
        )
        data = json.loads(raw_text)
        data["source"] = "gemini"
        parsed = RoutineResponse(**data)
        if len(parsed.routines) != 4:
            raise ValueError("Gemini returned invalid routine slot count")
        _ROUTINE_CACHE[cache_key] = (now_mono, parsed)
        return parsed
    except Exception as exc:
        logger.warning("Gemini routine generation fallback: %s", exc)
        resp = _fallback_routine(req)
        _ROUTINE_CACHE[cache_key] = (now_mono, resp)
        return resp


async def generate_chat_reply(req: ChatRequest) -> ChatResponse:
    """Answer household smog and air quality questions using Gemini or fallback."""
    client = _get_client()
    if not client:
        return _fallback_chat_reply(req)

    p = req.family_profile
    system_instruction = (
        f"You are AeroWise AI, a concise, practical urban air quality assistant. "
        f"Active context: City={req.city}, AQI={req.aqi}, PM2.5={req.pm25} µg/m³, "
        f"Family={p.family_name} ({p.members_count} members, {p.children_count} child, "
        f"{p.seniors_count} senior, sensitivities={', '.join(p.sensitivities)}, "
        f"commute={p.commute_mode}). "
        "Answer in 3-4 concise Markdown bullet points with concrete numbers and timings."
    )
    history_text = "\n".join(f"{t.role.upper()}: {t.content}" for t in req.history[-4:])
    full_prompt = f"{history_text}\nUSER: {req.message}".strip()

    try:
        reply_text = _generate_with_fallback(
            client,
            full_prompt,
            types.GenerateContentConfig(
                system_instruction=system_instruction,
                temperature=0.5,
            ),
        )
        return ChatResponse(reply=reply_text, source="gemini")
    except Exception as exc:
        logger.warning("Gemini chat fallback: %s", exc)
        return _fallback_chat_reply(req)


async def explain_impact(req: ImpactExplainRequest) -> ImpactExplainResponse:
    """Generate a 2-sentence health and carbon impact summary for active habits."""
    if not req.active_routines:
        return ImpactExplainResponse(
            explanation=(
                f"No low-emission habits are active yet for {req.family_profile.family_name}. "
                f"Toggle at least one routine in {req.city} to start cutting PM2.5 inhalation "
                "and CO₂ emissions."
            ),
            source="fallback",
        )

    fallback_text = (
        f"By shifting {', '.join(req.active_routines[:2])} and indoor timing in {req.city}, "
        f"{req.family_profile.family_name} reduced respiratory PM2.5 risk by "
        f"{req.total_pm25_pct}% and prevented {req.total_co2_kg:.1f} kg CO₂ emissions today."
    )

    client = _get_client()
    if not client:
        return ImpactExplainResponse(explanation=fallback_text, source="fallback")

    prompt = (
        f"Write exactly 2 concise, encouraging sentences explaining why these active choices "
        f"({', '.join(req.active_routines)}) for {req.family_profile.family_name} in {req.city} "
        f"(AQI {req.aqi}) cut PM2.5 inhalation by {req.total_pm25_pct}% and saved "
        f"{req.total_co2_kg:.1f} kg CO₂ today. Mention respiratory protection for "
        f"sensitivities ({', '.join(req.family_profile.sensitivities)})."
    )
    try:
        explanation_text = _generate_with_fallback(
            client,
            prompt,
            types.GenerateContentConfig(temperature=0.4),
        )
        return ImpactExplainResponse(explanation=explanation_text, source="gemini")
    except Exception as exc:
        logger.warning("Gemini impact-explain fallback: %s", exc)
        return ImpactExplainResponse(explanation=fallback_text, source="fallback")
