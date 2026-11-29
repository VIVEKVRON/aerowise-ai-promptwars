import os
from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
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

app = FastAPI(title="AeroWise AI API", version="1.4.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "gemini_configured": is_gemini_configured(),
    }


@app.get("/api/aqi", response_model=AqiResponse)
async def get_aqi(
    city: str = Query(default="New Delhi"),
    live: bool = Query(default=False),
):
    return await fetch_aqi_for_city(city=city, live=live)


@app.post("/api/routine", response_model=RoutineResponse)
async def post_routine(req: RoutineRequest):
    return await generate_routine(req)


@app.post("/api/chat", response_model=ChatResponse)
async def post_chat(req: ChatRequest):
    return await generate_chat_reply(req)


@app.post("/api/impact-explain", response_model=ImpactExplainResponse)
async def post_impact_explain(req: ImpactExplainRequest):
    return await explain_impact(req)


# Serve built Vite frontend in production (single-container deployment)
DIST_DIR = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if DIST_DIR.exists():
    assets_dir = DIST_DIR / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        candidate = DIST_DIR / full_path
        if full_path and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(DIST_DIR / "index.html")
