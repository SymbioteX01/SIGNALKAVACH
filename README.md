# SIGNALKAVACH

**Stop the scam before the money moves.**

SIGNALKAVACH is an AI-powered digital payment fraud prevention and response platform designed to help users identify suspicious payment requests, analyse scam indicators, understand financial threats, prevent unsafe payment decisions, and manage fraud incidents.

Built for **NIRMAAN 2027**, G.H. Raisoni College of Engineering and Management (GHRCEM), Pune.

---

## Problem Being Addressed

Digital payment users frequently encounter phishing SMS messages, malicious links, deceptive QR codes, fake refund requests, and urgency-based social engineering designed to trigger irreversible transfers before the user pauses to verify the recipient. SIGNALKAVACH aims to insert a clear, transparent verification and incident-response layer between suspicious payment prompts and final user action.

---

## Current Mission Status

**Mission 01 — Foundation & Repository Initialization (Complete baseline)**

Implemented in Mission 01:
- React 18 + TypeScript + Vite + Tailwind CSS shell (`frontend/`)
- FastAPI + Pydantic Settings + SQLAlchemy baseline (`backend/`)
- Functional `GET /api/v1/health` endpoint with structured error handling and security headers
- Verified frontend-to-backend connectivity with explicit `Connected`, `Disconnected`, and `Checking` states
- Automated unit/integration tests for backend (Pytest) and frontend (Vitest + React Testing Library)
- Environment-based configuration, `.env.example`, `.gitignore`, and engineering documentation

Not implemented yet (deferred to future missions):
- Fraud detection or risk-scoring engine
- Machine learning models or external AI API integration
- QR code decoding or screenshot OCR
- Pre-payment pause interception workflows
- Fraud incident management or PDF evidence generation
- User authentication and production deployment
- Full database schema and migrations

---

## Technology Stack

### Frontend
- **React 18** & **TypeScript** (strict mode)
- **Vite** (dev server & production bundler)
- **Tailwind CSS** (custom dark SOC theme tokens)
- **React Router** (`react-router-dom`)
- **TanStack Query** (`@tanstack/react-query`)
- **Lucide React** (`lucide-react`)
- **Vitest** & **React Testing Library** (with `jsdom`)

*(Zustand is intentionally not installed in Mission 01 because no cross-component client state exists yet beyond TanStack Query server state.)*

### Backend
- **Python 3.12** (3.11+ supported)
- **FastAPI** & **Uvicorn**
- **Pydantic v2** & **Pydantic Settings**
- **SQLAlchemy 2.0** (SQLite-first, PostgreSQL-ready configuration)
- **Pytest** & **HTTPX** (via FastAPI `TestClient`)

---

## Repository Structure

```text
SIGNALKAVACH/
├── frontend/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── app/
│   │   │   ├── pages/
│   │   │   │   ├── NotFoundPage.tsx
│   │   │   │   ├── OverviewPage.tsx
│   │   │   │   └── StatusPage.tsx
│   │   │   ├── App.tsx
│   │   │   ├── App.test.tsx
│   │   │   ├── providers.tsx
│   │   │   └── router.tsx
│   │   ├── components/
│   │   │   ├── HealthStatusCard.tsx
│   │   │   └── Layout.tsx
│   │   ├── lib/
│   │   │   ├── env.ts
│   │   │   └── queryClient.ts
│   │   ├── services/
│   │   │   ├── apiClient.ts
│   │   │   ├── healthService.ts
│   │   │   └── healthService.test.ts
│   │   ├── types/
│   │   │   └── health.ts
│   │   ├── index.css
│   │   ├── main.tsx
│   │   ├── test-setup.ts
│   │   └── vite-env.d.ts
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   ├── tsconfig.app.json
│   ├── tsconfig.node.json
│   └── vite.config.ts
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── v1/
│   │   │       ├── health.py
│   │   │       └── router.py
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   └── errors.py
│   │   ├── db/
│   │   │   └── session.py
│   │   ├── models/
│   │   ├── schemas/
│   │   │   └── health.py
│   │   ├── services/
│   │   │   └── health_service.py
│   │   └── main.py
│   ├── tests/
│   │   ├── conftest.py
│   │   └── test_health.py
│   ├── pytest.ini
│   └── requirements.txt
├── docs/
│   ├── architecture/
│   │   └── initial-architecture.md
│   ├── security/
│   │   └── security-baseline.md
│   └── decisions/
│       └── ADR-001-technology-stack.md
├── scripts/
│   ├── start-backend.ps1
│   └── start-frontend.ps1
├── .env.example
├── .gitignore
└── README.md
```

---

## Local Setup (Windows 11 / PowerShell)

### Prerequisites
- Python 3.11+ (verified with Python 3.12)
- Node.js 20+ and npm (verified with Node 24)
- Git

### 1. Environment Configuration

Copy `.env.example` if you want to override defaults:

```powershell
Copy-Item .env.example .env
Copy-Item frontend\.env.example frontend\.env.local
```

Both backend and frontend ship with safe local development defaults, so the project also starts cleanly without creating `.env` files first.

### 2. Backend Setup & Run (Terminal 1)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Or run the helper script from the repository root:

```powershell
.\scripts\start-backend.ps1
```

Health endpoint: `http://127.0.0.1:8000/api/v1/health`

Expected JSON response:

```json
{
  "status": "healthy",
  "service": "signalkavach-api",
  "version": "0.1.0"
}
```

Interactive OpenAPI docs (development/test only): `http://127.0.0.1:8000/docs`

### 3. Frontend Setup & Run (Terminal 2)

```powershell
cd frontend
npm install
npm run dev
```

Or run the helper script from the repository root:

```powershell
.\scripts\start-frontend.ps1
```

Open `http://localhost:5173` in a browser. The dashboard will display:
- **Connected** when FastAPI responds with a valid health payload.
- **Disconnected** when the backend is stopped, unreachable, times out, or returns an invalid response.
- **Checking** while a health probe is in flight.

---

## Testing & Build Commands

### Backend Tests

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

### Frontend Tests, Typecheck & Build

```powershell
cd frontend
npm test
npm run typecheck
npm run build
```

---

## Environment Variables

| Variable | Scope | Default | Purpose |
| --- | --- | --- | --- |
| `APP_NAME` | Backend | `signalkavach-api` | Service identifier returned by `/health` |
| `APP_VERSION` | Backend | `0.1.0` | Service version returned by `/health` |
| `APP_ENV` | Backend | `development` | `development`, `test`, or `production` (hides `/docs` in production) |
| `API_V1_PREFIX` | Backend | `/api/v1` | URL prefix for versioned API routes |
| `CORS_ORIGINS` | Backend | `http://localhost:5173,http://127.0.0.1:5173` | Explicit comma-separated allowed origins (wildcards rejected) |
| `DATABASE_URL` | Backend | `sqlite:///./signalkavach.db` | SQLAlchemy database URL (PostgreSQL-ready) |
| `LOG_LEVEL` | Backend | `INFO` | Application logging threshold |
| `VITE_API_BASE_URL` | Frontend | `http://127.0.0.1:8000` | Backend base URL used by the browser client |
| `VITE_API_PREFIX` | Frontend | `/api/v1` | Versioned API path prefix |
| `VITE_API_TIMEOUT_MS` | Frontend | `5000` | Fetch abort timeout in milliseconds (clamped 500–30000) |

Never place API keys or secrets inside `VITE_*` variables — Vite bundles them into client-side JavaScript.

---

## Documentation

- [Initial Architecture](docs/architecture/initial-architecture.md)
- [Security Baseline](docs/security/security-baseline.md)
- [ADR-001: Technology Stack](docs/decisions/ADR-001-technology-stack.md)

---

## Current Limitations

- Only the service foundation and `/api/v1/health` probe exist.
- No scam detection rules, URL checks, QR/OCR parsing, or AI analysis are implemented.
- No database tables, authentication, rate limiting, or deployment manifests exist yet.
- Designed strictly for lightweight local CPU-only development (~8 GB RAM) with no Docker or Redis required.
