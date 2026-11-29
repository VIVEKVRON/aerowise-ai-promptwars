# AGENTS.md — AeroWise AI

## Project Overview
**AeroWise AI** is a full-stack GenAI Urban Air Quality Assistant built for Hack2skill PromptWars (Challenge 6). It helps families and communities navigate severe winter smog and urban air pollution with low-emission daily routines, indoor air quality hacks, sustainable lifestyle swaps, and real-time health/carbon impact quantification.

## Architecture & Conventions
- **Frontend (`frontend/`):** React 18+ (Vite) + TypeScript + Tailwind CSS + `shadcn/ui`-style accessible primitives + `framer-motion` + `lucide-react`.
  - Uses a Vite dev proxy (`/api` -> `http://localhost:8000`) for local development.
  - State persistence via `localStorage` (family profile, toggled routines, active city, eco points).
  - Loads immediately with the **New Delhi, NCR (AQI 418)** preset on first paint.
  - Custom interactive SVG neighborhood map for hyperlocal AQI nodes and shared EV shuttles.
- **Backend (`backend/`):** Python FastAPI + `uvicorn` + `httpx` + `google-genai` (Gemini 2.5 Flash via `GEMINI_API_KEY`).
  - Stateless API design with graceful deterministic fallbacks when `GEMINI_API_KEY` is absent or rate-limited, or when Open-Meteo is unreachable.
  - In production, serves the built `frontend/dist` static bundle from `/` alongside `/api/*` endpoints.
- **Key Endpoints:**
  - `GET /api/health` — Health check for Render/Cloud Run.
  - `GET /api/aqi?city=<name>&live=<bool>` — Open-Meteo geocoding + air quality fetch with instant preset fallback.
  - `POST /api/routine` — Generates 4 daily routine items (with per-item `co2_kg`, `pm25_reduction_pct`, `eco_points`, `exposure_ug_m3`), indoor hacks, and lifestyle swaps.
  - `POST /api/chat` — Context-aware Gemini assistant injected with active city AQI, PM2.5, and family profile.
  - `POST /api/impact-explain` — Returns a 2-sentence personalized health & carbon impact explanation for toggled habits.

## Development & Verification Rules
- Never expose or hardcode `GEMINI_API_KEY` in source files; read from environment variables.
- Keep all TypeScript types strict (`tsc --noEmit` must pass with 0 errors).
- Verify UI flows in the live browser (routine toggles, city switching, family profile modal, AI chat, community hub drawers) and ensure zero console or CORS errors.
