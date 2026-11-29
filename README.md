# AeroWise AI — GenAI Urban Air Quality Assistant

Built for **Hack2skill PromptWars (Challenge 6: Urban Air Quality Assistant)**, **AeroWise AI** helps families and communities navigate severe winter smog and urban air pollution with tailored low-emission daily routines, indoor air quality hacks, sustainable lifestyle swaps, and real-time health & carbon impact quantification.

## Live Demo & Submission Links
- **Live App (Render):** https://aerowise-ai.onrender.com
- **Demo Video Walkthrough:** https://drive.google.com/file/d/1vozFqi8Sq9sbfDLDD03W4ivoeu70_rct/view?usp=sharing

## Architecture Overview
- **Frontend (`frontend/`):** React + TypeScript + Vite + Tailwind CSS + Radix (`shadcn/ui` primitives) + Framer Motion + Lucide icons.
  - Loads immediately with the **New Delhi, NCR (AQI 418)** severe winter smog preset.
  - Persists household profile and toggled routines in `localStorage`.
  - Features a custom interactive SVG neighborhood AQI node & EV shuttle map.
- **Backend (`backend/`):** FastAPI + `uvicorn` + `httpx` + `google-genai` (`gemini-2.5-flash`).
  - Fetches live air quality data via **Open-Meteo Geocoding & Air Quality API** (no API key required) with instant Demo Presets (`New Delhi, NCR`, `Bengaluru`, `Mumbai`).
  - Graceful deterministic fallbacks if `GEMINI_API_KEY` is omitted or rate-limited.
  - Serves `frontend/dist` directly from `/` in production for single-URL deployment.

## Local Setup

### 1. Backend
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate | macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # Optional: add GEMINI_API_KEY
uvicorn main:app --reload --port 8000
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api/*` to `http://localhost:8000`.

### 3. Production Docker Build (Single URL)
```bash
docker build -t aerowise-ai .
docker run -p 8000:8000 -e GEMINI_API_KEY=your_key aerowise-ai
```

## Testing & Architecture Quality
- **Backend (`pytest` + `ruff` + `mypy`):** Covers `/api/health`, `/api/aqi` (presets + Open-Meteo mocking + timeout fallback + 10-minute TTL cache), `/api/routine`, `/api/chat`, `/api/impact-explain`, security headers, sliding-window IP rate limiting (`429`), strict CORS origin filtering, and Pydantic `422` validation bounds (`90%+` coverage, `--cov-fail-under=85`).
  ```bash
  cd backend
  ruff check .
  mypy .
  pytest
  ```
- **Frontend (`vitest` + React Testing Library + `eslint-plugin-jsx-a11y`):** Covers deterministic carbon/PM2.5/eco-point impact math, routine toggle persistence in `localStorage`, keyboard navigation (`Enter`/`Space` on SVG map pins), `aria-live` landmarks, `ErrorBoundary` recovery, and lazy-loaded modals.
  ```bash
  cd frontend
  npm run lint
  npx tsc --noEmit
  npm test
  npm run build
  ```
- **Security & Performance:** FastAPI runs as a non-root container user (`appuser`) with Docker `HEALTHCHECK`, `GZipMiddleware`, `SecurityHeadersMiddleware` (CSP, `X-Frame-Options: DENY`, `nosniff`, `Permissions-Policy`), and a shared `httpx.AsyncClient` lifespan pool; Vite splits `framer-motion`, `lucide-react`, and Radix UI vendor chunks while wrapping the UI in `<MotionConfig reducedMotion="user">` and a skip-to-content landmark. GitHub Actions (`.github/workflows/ci.yml`) runs every check on push to `main`.

## 60-Second PromptWars Demo Script
1. **0:00–0:15 (Problem & First Paint):** Point out the **New Delhi, NCR — AQI 418 (Severe Winter Smog Alert)** banner and the tailored morning briefing for **The Sharma Family** (child + senior + asthma sensitivity).
2. **0:15–0:30 (Interactive Impact Math):** Toggle off/on the **08:30 AM Metro + Shared EV Shuttle** or **07:00 AM Indoor Routine** switches—watch the 3 Framer Motion rings (**CO₂ Saved**, **PM2.5 Inhalation Avoided**, **Eco Points**), the **PM2.5 comparison bar**, and the **Direct Impact Explanation** update live.
3. **0:30–0:45 (GenAI Assistant & Hacks):** Click **DIY Box-Fan HEPA Hack** to show the step-by-step Corsi-Rosenthal filter modal, cycle **Sustainable Lifestyle Swaps**, and trigger **Generate Cleanest Commute Route** in the AI chat.
4. **0:45–1:00 (City Switch & Community Hub):** Switch cities in the top dropdown (e.g., **Bengaluru — AQI 112** or fetch a live city via Open-Meteo), inspect pins on the **Neighborhood AQI SVG Map**, and open **Neighbor Carpool Matching**.
