<div align="center">

<img src="docs/assets/signalkavach-banner.svg" alt="SignalKavach — Stop the scam before the money moves" width="100%" />

<br />

# 🛡️ SignalKavach

**Stop the scam before the money moves.**

An explainable digital payment fraud prevention, pre-payment protection, and incident-response platform built for **NIRMAAN 2027** — G.H. Raisoni College of Engineering and Management (GHRCEM), Pune.

<p align="center">
  <a href="https://signalkavach.vercel.app">
    <img src="https://img.shields.io/badge/LIVE_DEMO-signalkavach.vercel.app-3B36C4?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo on Vercel" />
  </a>
  <a href="https://github.com/SymbioteX01/SIGNALKAVACH">
    <img src="https://img.shields.io/badge/GITHUB-SymbioteX01%2FSIGNALKAVACH-16143A?style=for-the-badge&logo=github&logoColor=white" alt="GitHub Repository" />
  </a>
  <a href="#-testing--verification">
    <img src="https://img.shields.io/badge/BACKEND_TESTS-49_PASSED-15803D?style=for-the-badge&logo=pytest&logoColor=white" alt="Backend Tests Passing" />
  </a>
  <a href="#-testing--verification">
    <img src="https://img.shields.io/badge/FRONTEND_TESTS-10_PASSED-15803D?style=for-the-badge&logo=vitest&logoColor=white" alt="Frontend Tests Passing" />
  </a>
  <a href="#-security--privacy-guardrails">
    <img src="https://img.shields.io/badge/NPM_AUDIT-0_VULNERABILITIES-10B981?style=for-the-badge&logo=npm&logoColor=white" alt="Zero npm vulnerabilities" />
  </a>
</p>

<p align="center">
  <a href="https://signalkavach.vercel.app"><strong>🌐 Open Live App</strong></a> ·
  <a href="#-screenshots"><strong>📸 Screenshots</strong></a> ·
  <a href="#-architecture"><strong>🏗️ Architecture</strong></a> ·
  <a href="#-quick-start-windows-11"><strong>🚀 Quick Start</strong></a> ·
  <a href="#-api-reference"><strong>🔌 API Docs</strong></a> ·
  <a href="docs/mission-control.md"><strong>📋 Mission Control</strong></a>
</p>

</div>

---

## 🎯 Why SignalKavach?

Digital payment users routinely encounter urgent electricity-disconnection SMS scams, fake KYC warnings, deceptive links, misleading UPI collect requests, and unverified QR codes designed to push irreversible transfers before anyone pauses to double-check.

**SignalKavach** inserts one calm, explainable safety workflow between a suspicious prompt and a financial decision:

> **DETECT → EXPLAIN → PREVENT → RESPOND**

Unlike opaque URL checkers or black-box AI chatbots, SignalKavach combines:
- 🔍 **Multi-modal input inspection** (text, URLs, QR images, screenshots)
- 🧠 **Deterministic, capped, non-probabilistic risk scoring** (`0–100`, immune to prompt injection)
- 💬 **Optional AI explanations** with strict validation and safe local fallback
- 🛑 **Pre-payment pause simulation** showing *why* a request looks risky before any money moves
- 📂 **Structured incident tracking** with immutable **SHA-256** evidence digests and **PDF case reports**
- 📞 **India-specific cyber response steps** (`1930` helpline & `cybercrime.gov.in`)

> 🔒 **Zero-Credential Guarantee:** SignalKavach **never** asks for your OTP, UPI PIN, bank password, or CVV, and **never** initiates or blocks real bank transactions.

---

## 📸 Screenshots

> Captured from the running SignalKavach light-mode app connected to the local FastAPI + SQLite backend with clearly labelled synthetic demo scenarios.

### 🏠 Safety Centre Dashboard (`/` — Home)
<img src="docs/assets/screenshots/home-dashboard.png" alt="SignalKavach Safety Centre Dashboard" width="100%" />

### 📊 Risk Distribution & Live Server Connection
<img src="docs/assets/screenshots/home-analytics.png" alt="SignalKavach Risk Analytics and Server Connection" width="100%" />

<table>
  <tr>
    <td width="50%">
      <p align="center"><strong>🔍 Multi-Modal Threat Scanner (<code>/check</code>)</strong></p>
      <img src="docs/assets/screenshots/threat-scanner.png" alt="SignalKavach Threat Scanner" width="100%" />
    </td>
    <td width="50%">
      <p align="center"><strong>🛑 Pre-Payment Pause Simulation (<code>/protection</code>)</strong></p>
      <img src="docs/assets/screenshots/payment-protection.png" alt="SignalKavach Payment Protection Simulation" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%">
      <p align="center"><strong>📂 Incident Reports Register (<code>/incidents</code>)</strong></p>
      <img src="docs/assets/screenshots/incident-reports.png" alt="SignalKavach Incident Reports" width="100%" />
    </td>
    <td width="50%">
      <p align="center"><strong>⚙️ Settings &amp; System Health (<code>/settings</code>)</strong></p>
      <img src="docs/assets/screenshots/settings-health.png" alt="SignalKavach Settings and System Health" width="100%" />
    </td>
  </tr>
</table>

---

## ✨ Core Features

| Module | Route | What It Does |
| --- | --- | --- |
| **🏠 Home Dashboard** | `/` | Live scan & incident counts, `Do this next` action queue, `Recently checked` feed, risk distribution chart, and live backend health status. |
| **🔍 Threat Scanner** | `/check` | Inspects **Messages** (NFKC + zero-width stripping), **Links** (SSRF-safe lexical parsing, **zero outbound fetches**), **QR codes** (OpenCV decoding of `upi://pay` URIs & URLs), and **Screenshots** (optional Tesseract OCR with honest fallback). |
| **📊 Risk Analysis** | `/analysis` | Shows `0–100` additive rule score (**explicitly not a probability**), quoted evidence indicators, per-category caps, rule versions, plain-language explanation, and transparent `provider` / `ai_status` badges. |
| **🛑 Before You Pay** | `/protection` | Dramatic crimson-framed stop-and-check intervention card (`Your money has not moved`) with 3 demo scenarios, optional live backend analysis, and clear simulation-only disclaimer. |
| **📂 My Reports** | `/incidents` | Create, search, and filter suspected fraud incidents across `OPEN`, `UNDER_REVIEW`, `ACTION_REQUIRED`, `RESOLVED`, and `CLOSED` statuses. |
| **🧾 Evidence & PDF** | `/incidents/:id` | Chronological timeline, Indian `1930` / `cybercrime.gov.in` response checklist, immutable UUID-stored evidence files with **SHA-256** integrity digests, and **ReportLab PDF** export. |
| **⚙️ Settings & Health** | `/settings` | Browser-local display preferences, module readiness overview, public API configuration, and verified `/api/v1/health` JSON payload. |

---

## 🧰 Technology Stack

<div align="center">

### Frontend
![React 18](https://img.shields.io/badge/React_18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript_5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite_6-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![React Router](https://img.shields.io/badge/React_Router_7-CA4245?style=for-the-badge&logo=reactrouter&logoColor=white)
![TanStack Query](https://img.shields.io/badge/TanStack_Query_5-FF4154?style=for-the-badge&logo=reactquery&logoColor=white)
![Zod](https://img.shields.io/badge/Zod_4-3E67B1?style=for-the-badge&logo=zod&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest_5-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)

### Backend & Intelligence
![Python 3.12](https://img.shields.io/badge/Python_3.12-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Pydantic v2](https://img.shields.io/badge/Pydantic_v2-E92063?style=for-the-badge&logo=pydantic&logoColor=white)
![SQLAlchemy 2](https://img.shields.io/badge/SQLAlchemy_2.0-D71F00?style=for-the-badge&logo=sqlalchemy&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)
![PostgreSQL Ready](https://img.shields.io/badge/PostgreSQL_Ready-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![OpenCV](https://img.shields.io/badge/OpenCV-5C3EE8?style=for-the-badge&logo=opencv&logoColor=white)
![ReportLab](https://img.shields.io/badge/ReportLab_PDF-DC2626?style=for-the-badge&logo=adobeacrobatreader&logoColor=white)
![Anthropic Claude](https://img.shields.io/badge/Claude_API_(Optional)-D97757?style=for-the-badge&logo=anthropic&logoColor=white)
![Ruff](https://img.shields.io/badge/Ruff-D7FF64?style=for-the-badge&logo=ruff&logoColor=black)

### Hosting & Tooling
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)
![Render Ready](https://img.shields.io/badge/Render_Ready-46E3B7?style=for-the-badge&logo=render&logoColor=black)
![Alembic](https://img.shields.io/badge/Alembic-6B7280?style=for-the-badge&logo=python&logoColor=white)
![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)

</div>

> Built specifically as a **lightweight CPU-only modular monolith** for smooth development on Windows 11 (~8 GB RAM) — no Docker, Redis, or heavy local LLMs required.

---

## 🏗️ Architecture

```mermaid
flowchart LR
    U["User Browser (React 18 + Vite)"] -->|"HTTPS / REST JSON"| API["FastAPI API v1"]
    subgraph Backend["SignalKavach Backend (Modular Monolith)"]
        API --> MW["Security Headers + Rate Limiter + CORS"]
        MW --> SCAN["Multimodal Scanner (Text / SSRF-safe URL / OpenCV QR / OCR)"]
        SCAN --> RULES["Deterministic Rule Engine v1.0 (10 Categories + Negation Guard)"]
        RULES --> RISK["Weighted Risk Scorer v1.0 (Capped 0-100, Not Probability)"]
        RISK --> AI["Claude Adapter (Optional, Untrusted-Tag Isolated)"]
        AI -.->|"Fallback"| LOCAL["Deterministic Local Explainer"]
        API --> DB[("SQLAlchemy 2.0 (SQLite / PostgreSQL)")]
        API --> EV["Immutable UUID Storage + SHA-256"]
        API --> PDF["ReportLab PDF Exporter"]
    end
```

### Database Schema (7 Tables via Alembic `0001_initial_schema`)
`scans` · `scan_indicators` · `incidents` · `incident_events` · `evidence_files` · `risk_rules` · `audit_logs`

---

## 🔌 API Reference

All endpoints are served under `/api/v1`:

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/v1/health` | Service liveness check (`status`, `service`, `version`) |
| `POST` | `/api/v1/scans/text` | Normalize, detect rules, score, explain & persist text message |
| `POST` | `/api/v1/scans/url` | SSRF-safe lexical URL inspection (**no network fetch**) |
| `POST` | `/api/v1/scans/qr` | Validate image magic bytes & decode QR via OpenCV |
| `POST` | `/api/v1/scans/image` | Validate screenshot & run Tesseract OCR when available |
| `GET` | `/api/v1/scans` | List persisted scans |
| `GET` | `/api/v1/scans/{id}` | Retrieve a single scan analysis |
| `POST` | `/api/v1/incidents` | Log a suspected fraud incident |
| `GET` | `/api/v1/incidents` | List, search, and filter incidents by status |
| `GET` | `/api/v1/incidents/{id}` | Retrieve incident details, timeline & evidence |
| `PATCH` | `/api/v1/incidents/{id}` | Update status/severity & record timeline note |
| `POST` | `/api/v1/incidents/{id}/evidence` | Store immutable evidence & compute SHA-256 digest |
| `GET` | `/api/v1/incidents/{id}/report` | Download XML-escaped ReportLab PDF report |
| `GET` | `/api/v1/dashboard/summary` | Aggregate live KPI counts, risk mix & recent activity |

---

## 🚀 Quick Start (Windows 11)

### 1. Clone the Repository
```powershell
git clone https://github.com/SymbioteX01/SIGNALKAVACH.git
cd SIGNALKAVACH
```

### 2. Backend Setup & Run (Terminal 1)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload
```
*(Or run `.\scripts\start-backend.ps1` from the repository root.)*

### 3. Optional — Seed 5 Synthetic Demo Scenarios
```powershell
backend\.venv\Scripts\python.exe scripts\seed-demo-data.py
```

### 4. Frontend Setup & Run (Terminal 2)
```powershell
cd frontend
npm install
npm run dev
```
*(Or run `.\scripts\start-frontend.ps1` from the repository root.)*

Open **`http://localhost:5173`** and confirm the top-right badge shows **`Live API · Connected`**.

---

## 🧪 Testing & Verification

| Suite | Command | Verified Result |
| --- | --- | --- |
| **Pytest** (unit, E2E, Alembic, security) | `cd backend; .\.venv\Scripts\python.exe -m pytest -v` | ✅ **49 passed** (1 non-blocking Starlette `httpx2` notice) |
| **Ruff** (lint & imports) | `cd backend; .\.venv\Scripts\python.exe -m ruff check app tests` | ✅ **All checks passed!** |
| **TypeScript** (strict mode) | `cd frontend; npm run typecheck` | ✅ **Exit 0** |
| **Vitest + RTL** | `cd frontend; npm test` | ✅ **10 passed** (2 test files) |
| **Production Build** | `cd frontend; npm run build` | ✅ **Exit 0** (`dist/`) |
| **npm Audit** | `cd frontend; npm audit` | ✅ **0 vulnerabilities** |

---

## 🔐 Security & Privacy Guardrails

- **No SSRF:** URL scanner performs purely lexical checks — zero DNS or outbound HTTP requests.
- **No Upload Execution / Path Traversal:** Magic-byte validation (`PNG`, `JPEG`, `WebP`, `PDF`, UTF-8 `TXT`), 5 MB size cap, PIL decompression-bomb guard, stripped filenames, and exclusive UUID writes (`backend/storage/`).
- **No Prompt Injection Authority:** User content is PII-redacted and isolated inside `<untrusted_evidence>` XML tags; Claude cannot alter deterministic `risk_score` or `risk_level`.
- **SQLi & XSS Defenses:** Parameterized SQLAlchemy queries, React JSX escaping, and `xml.sax.saxutils.escape()` on all dynamic ReportLab PDF fields.
- **HTTP Hardening:** Explicit CORS allowlist (wildcards rejected), in-memory sliding-window rate limiter (`429` + `Retry-After`), `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cache-Control: no-store`.
- **Zero Secrets Committed:** `.env*`, `*.db`, and `backend/storage/` are ignored in `.gitignore`.

---

## ⚠️ Honest Limitations & Deployment Status

- **Live Deployment:** The **frontend** is live at [https://signalkavach.vercel.app](https://signalkavach.vercel.app). The **FastAPI backend** blueprint is ready in [`render.yaml`](render.yaml) — until hosted on a Python service with `CORS_ORIGINS=https://signalkavach.vercel.app` and `VITE_API_BASE_URL` updated in Vercel, the hosted frontend intentionally displays **`Server offline`**.
- **Risk Score ≠ Probability:** Scores reflect weighted deterministic rules (`0–100`), not statistical probabilities of fraud. No synthetic ML accuracy numbers are fabricated.
- **Optional External Tools:**
  - **Claude API:** Verified via mocked HTTPX tests; uses honest `local-fallback · unconfigured` when `ANTHROPIC_API_KEY` is unset.
  - **Tesseract OCR:** Screenshot text extraction runs only when Tesseract is installed on the host; otherwise returns `ocr_status: "unavailable"`.
- **Prototype Auth Scope:** Uses an explicit `local-demo-profile` and single-process rate limiter; multi-user accounts and shared rate limiting are planned before public multi-tenant launch.
- **Integrity Disclaimer:** SHA-256 hashes verify file integrity relative to upload time only — they do not prove original sender identity or legal admissibility.

---

## 📁 Documentation Index

| Document | Description |
| --- | --- |
| [docs/mission-control.md](docs/mission-control.md) | 12-mission tracker, commits, tests & Gate 12 verification |
| [docs/architecture/initial-architecture.md](docs/architecture/initial-architecture.md) | Modular monolith design & API communication |
| [docs/decisions/ADR-001-technology-stack.md](docs/decisions/ADR-001-technology-stack.md) | Technology choices & rationale |
| [docs/research/risk-model-and-ml-evaluation.md](docs/research/risk-model-and-ml-evaluation.md) | Weighted scoring bands & ML policy |
| [docs/security/security-baseline.md](docs/security/security-baseline.md) | Baseline security controls |
| [docs/security/final-security-audit.md](docs/security/final-security-audit.md) | 17-area security audit & accepted limitations |
| [docs/testing/quality-report.md](docs/testing/quality-report.md) | Full test breakdown & tooling honesty notes |
| [docs/competition/presentation-outline.md](docs/competition/presentation-outline.md) | 12-slide NIRMAAN 2027 deck & judge Q&A prep |
| [docs/competition/demo-script.md](docs/competition/demo-script.md) | 5-minute live demo script & offline backup |
| [docs/competition/deployment-guide.md](docs/competition/deployment-guide.md) | Vercel & Render deployment guide |

---

<div align="center">

Built for **NIRMAAN 2027** · G.H. Raisoni College of Engineering and Management, Pune  
**SignalKavach** — *Stop the scam before the money moves.*

</div>
