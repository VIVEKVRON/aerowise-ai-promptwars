"""FastAPI application entrypoint for AeroWise AI."""

from contextlib import asynccontextmanager
from pathlib import Path

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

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


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Manage a shared httpx.AsyncClient connection pool across app lifetime."""
    async with httpx.AsyncClient(timeout=6.0) as client:
        app.state.http_client = client
        yield


app = FastAPI(title="AeroWise AI API", version="1.4.0", lifespan=lifespan)

app.add_middleware(GZipMiddleware, minimum_size=500)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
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
    async def serve_spa(full_path: str):
        """Serve static assets or fall back to index.html for SPA routing."""
        candidate = DIST_DIR / full_path
        if full_path and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(DIST_DIR / "index.html")
