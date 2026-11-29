"""FastAPI application entrypoint for AeroWise AI."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from core.config import settings
from core.exceptions import register_exception_handlers
from core.logging import get_logger
from core.security import RateLimitMiddleware, SecurityHeadersMiddleware
from models import (
    AqiResponse,
    ChatRequest,
    ChatResponse,
    ImpactExplainRequest,
    ImpactExplainResponse,
    RoutineRequest,
    RoutineResponse,
)
from services.aqi_service import fetch_aqi_for_city
from services.genai_service import (
    explain_impact,
    generate_chat_reply,
    generate_routine,
    is_gemini_configured,
)

load_dotenv()
logger = get_logger("aerowise.app")


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Manage a shared httpx.AsyncClient connection pool across app lifetime."""
    async with httpx.AsyncClient(timeout=settings.http_timeout_seconds) as client:
        app.state.http_client = client
        logger.info("AeroWise AI backend started (gemini_configured=%s)", is_gemini_configured())
        yield
        logger.info("AeroWise AI backend shutting down")


app = FastAPI(title=settings.app_title, version=settings.app_version, lifespan=lifespan)

register_exception_handlers(app)

app.add_middleware(GZipMiddleware, minimum_size=500)
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(RateLimitMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)


@app.get("/api/health")
async def health() -> dict[str, str | bool]:
    """Return service health and Gemini configuration status."""
    return {
        "status": "ok",
        "gemini_configured": is_gemini_configured(),
    }


@app.get("/api/aqi", response_model=AqiResponse)
async def get_aqi(
    request: Request,
    city: str = Query(default="New Delhi", min_length=1, max_length=100),
    live: bool = Query(default=False),
) -> AqiResponse:
    """Fetch AQI and hyperlocal sensor nodes for a city (cached with 10-minute TTL)."""
    http_client: httpx.AsyncClient | None = getattr(request.app.state, "http_client", None)
    return await fetch_aqi_for_city(city=city, live=live, client=http_client)


@app.post("/api/routine", response_model=RoutineResponse)
async def post_routine(req: RoutineRequest) -> RoutineResponse:
    """Generate tailored daily routines, indoor hacks, and lifestyle swaps."""
    return await generate_routine(req)


@app.post("/api/chat", response_model=ChatResponse)
async def post_chat(req: ChatRequest) -> ChatResponse:
    """Answer household smog and air quality questions with city/profile context."""
    return await generate_chat_reply(req)


@app.post("/api/impact-explain", response_model=ImpactExplainResponse)
async def post_impact_explain(req: ImpactExplainRequest) -> ImpactExplainResponse:
    """Explain the respiratory and carbon impact of currently active routine habits."""
    return await explain_impact(req)


# Serve built Vite frontend in production (single-container deployment)
DIST_DIR = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if DIST_DIR.exists():
    assets_dir = DIST_DIR / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str) -> FileResponse:
        """Serve static assets or fall back to index.html for SPA routing."""
        candidate = DIST_DIR / full_path
        if full_path and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(DIST_DIR / "index.html")
