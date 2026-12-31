# ADR-001: Initial Technology Stack

- **Status:** Accepted
- **Date:** 2026-12-31
- **Context:** Mission 01 — SIGNALKAVACH Foundation & Repository Initialization (NIRMAAN 2027)

---

## Decision

Adopt a lightweight, CPU-only modular monolith using:

- **Frontend:** React 18, TypeScript (strict mode), Vite, Tailwind CSS v3, React Router v7, TanStack Query v5, Lucide React, Vitest, React Testing Library (`jsdom`).
- **Backend:** Python 3.12 (3.11+ compatible), FastAPI, Uvicorn, Pydantic v2, Pydantic Settings v2, SQLAlchemy 2.0, Pytest, HTTPX.
- **Database:** SQLite for initial local development, configured through `DATABASE_URL` so PostgreSQL can be adopted later without rewriting the data layer.
- **Client State:** Defer Zustand until shared client-side UI state exists beyond server-state caching managed by TanStack Query.
- **Local Infrastructure:** Direct Windows 11 PowerShell execution (`venv` + `npm`) with no Docker or Redis in Mission 01.

---

## Rationale

1. **Hardware Fit (~8 GB RAM, CPU-only):** Vite + FastAPI + SQLite run comfortably within a few hundred megabytes of memory, leaving ample headroom for a browser and editor on Windows 11.
2. **Solo Developer Velocity:** TypeScript strict mode on the frontend and Pydantic v2 validation on the backend catch contract mismatches early without heavy boilerplate.
3. **Ecosystem & Tooling Compatibility:** React 18 + Tailwind CSS v3 + React Router v7 + TanStack Query v5 are mature, widely documented, free of known npm audit advisories, and well supported by testing libraries and AI coding assistants.
4. **Clear Migration Path:** SQLAlchemy 2.0 and environment-driven `DATABASE_URL` keep the initial setup zero-configuration while avoiding lock-in to SQLite.
5. **Restraint Over Premature Complexity:** Excluding Docker, Redis, message queues, and unused state libraries avoids operational overhead that provides no value before fraud analysis workflows exist.

---

## Consequences

- **Positive:** Fast cold starts, simple local onboarding, predictable builds, low RAM usage, and clean automated unit tests requiring no external services.
- **Trade-offs:**
  - SQLite is unsuitable for high-concurrency multi-writer production workloads; migrating to PostgreSQL and adding Alembic migrations will be required before multi-user deployment.
  - Running backend and frontend separately requires two terminals (mitigated via `scripts/start-backend.ps1` and `scripts/start-frontend.ps1`).
  - Tailwind CSS v3 is pinned rather than v4 to maximize stability with PostCSS/Vite tooling; upgrading later remains straightforward if needed.
