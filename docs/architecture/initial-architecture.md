# Initial Architecture — Mission 01

## Overview

SIGNALKAVACH begins as a **lightweight modular monolith** split into two cleanly separated applications within one repository:

- `frontend/` — Single-page React + TypeScript application served by Vite during development.
- `backend/` — FastAPI HTTP service organized by responsibility (`api`, `core`, `db`, `models`, `schemas`, `services`).

This keeps solo development fast, debuggable, and well within an 8 GB RAM CPU-only Windows 11 workstation while leaving clear module seams for later expansion.

```text
Browser (React 18 + Vite, :5173)
        │
        │  GET /api/v1/health (timeout + runtime validation)
        ▼
FastAPI Application (:8000)
  ├── Security headers middleware
  ├── CORSMiddleware (explicit origins only)
  ├── Global structured error handlers
  ├── api/v1/health.py  ──► services/health_service.py ──► schemas/health.py
  └── db/session.py (lazy SQLAlchemy 2.0 engine, no tables yet)
```

---

## Frontend Responsibilities

- Present the SIGNALKAVACH operations shell with a clear dark security-console visual language (`#080B12` canvas, `#111827` panels, `#10B981` emerald accent, `#94A3B8` secondary text, `#EF4444` warning/disconnected state).
- Remain strictly honest about active capabilities: only `Overview` (`/`) and `System Status` (`/status`) routes are active; planned modules are visibly marked as not built yet.
- Communicate with the backend exclusively through a centralized typed client (`src/services/apiClient.ts`) configured via `src/lib/env.ts`.
- Use TanStack Query (`retry: false`, `refetchOnWindowFocus: false`) to track health probe state without infinite retries against an offline backend.
- Validate JSON response contracts at runtime (`isHealthPayload`) before reporting `Connected`.

## Backend Responsibilities

- Provide an application factory (`create_app`) in `app/main.py` for clean startup and isolated test instantiation.
- Load and validate environment configuration through Pydantic Settings (`app/core/config.py`), rejecting wildcard CORS origins and disabling interactive docs in production.
- Return consistent, non-leaking error envelopes (`app/core/errors.py`) for HTTP errors, validation errors, and unhandled exceptions.
- Separate routing (`app/api/v1/`), domain logic (`app/services/`), and wire contracts (`app/schemas/`).
- Attach defensive response headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Cache-Control: no-store` on API routes).

---

## API Communication

- Default local base URL: `http://127.0.0.1:8000` (avoids Windows IPv6 `localhost` fallback latency against Uvicorn's default IPv4 bind).
- Default versioned prefix: `/api/v1`.
- Current implemented endpoint: `GET /api/v1/health`.
- Timeout enforced client-side using `AbortController` (`VITE_API_TIMEOUT_MS`, default `5000` ms).
- Three truthful UI states: `Checking`, `Connected`, `Disconnected`.

---

## Database Strategy

- SQLAlchemy 2.0 is configured in `app/db/session.py` with a declarative `Base` class and a lazy engine factory (`get_engine()`).
- Local development defaults to SQLite (`sqlite:///./signalkavach.db`), applying `connect_args={"check_same_thread": False}` only when the URL uses SQLite.
- PostgreSQL migration later requires only changing `DATABASE_URL` (e.g., `postgresql+psycopg://...`), installing the Postgres driver, and adding schema migrations (such as Alembic) when tables are introduced.
- No ORM tables or database files are created during Mission 01 startup or health checks.

---

## Future Intelligence-Engine Integration

Future missions will plug new modules behind the existing service boundary without rewriting the frontend API layer or backend bootstrap:

1. **Deterministic Rules & Indicator Engine** (`backend/app/services/analysis/`) — inspect payment text, URLs, UPI handles, and urgency patterns purely as untrusted text (never opening user-supplied links automatically).
2. **QR / OCR Extraction** — parse uploaded QR payloads or screenshots safely in isolated helper services with strict file type and size limits.
3. **Optional AI Explanation Layer** — augment deterministic risk factors with plain-language explanations via a server-side adapter so API keys never reach the browser.
4. **Incident Management & Evidence Export** — persist user-submitted incident timelines and checklist state using SQLAlchemy models and migrations.
5. **Client State Expansion** — introduce Zustand only when multi-screen shared client state genuinely warrants it.
