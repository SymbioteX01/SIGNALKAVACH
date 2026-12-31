# SIGNALKAVACH

**Stop the scam before the money moves.**

SIGNALKAVACH is a lightweight, explainable cybersecurity and digital payment fraud prevention and response platform built for **NIRMAAN 2027**, G.H. Raisoni College of Engineering and Management (GHRCEM), Pune.

**Workflow:** `DETECT → EXPLAIN → PREVENT → RESPOND`

---

## Key Features (All 12 Missions Implemented)

- **Threat Operations Dashboard (`/`):** Combined obsidian architectural hairline aesthetic (`the-goonies.webflow.io`-inspired brutalist layout × calm SignalKavach safety utility) with live KPI metrics, risk mix breakdown, recent scans/incidents, and real `/api/v1/health` connectivity status.
- **Multi-Modal Threat Scanner (`/check`):**
  - Suspicious **Text** normalization (Unicode NFKC + zero-width char stripping), URL/UPI extraction.
  - SSRF-safe **URL** lexical analysis (zero outbound fetches, IP/loopback, punycode, userinfo redaction, double encoding, shorteners).
  - **QR Code** decoding via OpenCV (`upi://pay` URI & URL parsing) with magic-byte & size validation.
  - **Screenshot** validation with optional Tesseract OCR (reports `unavailable` honestly when Tesseract is not installed on host).
- **Deterministic Detection & Explainable Risk Engine (`/analysis`):**
  - 10 versioned, context-sensitive rule categories (`RULE_ENGINE_VERSION = 1.0.0`) with defensive negation guards ("never share your OTP" does not trigger false positives).
  - Weighted, deduplicated, per-category capped `0–100` score (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`) explicitly marked as **not** a probability of fraud.
- **Claude AI Explanation Adapter + Safe Local Fallback:**
  - PII-minimized, `<untrusted_evidence>` prompt-injection-isolated Anthropic Messages API client with strict Pydantic validation and zero score-mutation authority. Falls back honestly to deterministic local explanations when `ANTHROPIC_API_KEY` is unset or unavailable.
- **Payment Protection Simulation (`/protection`):**
  - Preventive stop-and-check UX with 3 labelled demo scenarios, optional live analysis call, and explicit simulation-only disclaimer (no real payment initiated or intercepted).
- **Incident Management & Evidence Preservation (`/incidents`, `/incidents/:id`):**
  - SQLAlchemy 2.0 relational schema (7 tables) with Alembic migration `0001_initial_schema`.
  - Status lifecycle (`OPEN`, `UNDER_REVIEW`, `ACTION_REQUIRED`, `RESOLVED`, `CLOSED`), chronological timelines, search/filtering.
  - Safe immutable evidence storage (random UUID filenames, magic-byte validation, reproducible **SHA-256** integrity digests).
  - **ReportLab PDF** case report export with XML-escaped user fields, linked scan indicators, SHA-256 inventory, and `1930` / `cybercrime.gov.in` guidance.
- **Settings & System Health (`/settings`):**
  - Browser-local display preferences, live backend module readiness, public client configuration, and verified `/api/v1/health` JSON payload.

---

## API Contracts (`/api/v1`)

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/v1/health` | Service liveness check |
| `POST` | `/api/v1/scans/text` | Analyze text message & persist |
| `POST` | `/api/v1/scans/url` | SSRF-safe lexical URL analysis & persist |
| `POST` | `/api/v1/scans/qr` | Decode & analyze QR image via OpenCV |
| `POST` | `/api/v1/scans/image` | Validate screenshot & run OCR if installed |
| `GET` | `/api/v1/scans` | List persisted scan history |
| `GET` | `/api/v1/scans/{id}` | Retrieve single persisted scan |
| `POST` | `/api/v1/incidents` | Create incident (optionally linked to scan) |
| `GET` | `/api/v1/incidents` | List/filter/search incidents |
| `GET` | `/api/v1/incidents/{id}` | Get incident details, timeline & evidence |
| `PATCH` | `/api/v1/incidents/{id}` | Update status/severity & append timeline event |
| `POST` | `/api/v1/incidents/{id}/evidence` | Upload immutable evidence & record SHA-256 |
| `GET` | `/api/v1/incidents/{id}/report` | Download ReportLab PDF incident report |
| `GET` | `/api/v1/dashboard/summary` | Aggregate live dashboard counts & recent records |

---

## Local Setup (Windows 11 / PowerShell)

### 1. Backend (Terminal 1)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload
```
Or run `.\scripts\start-backend.ps1` from the repo root.

### 2. Optional Demo Scenarios
```powershell
backend\.venv\Scripts\python.exe scripts\seed-demo-data.py
```

### 3. Frontend (Terminal 2)
```powershell
cd frontend
npm install
npm run dev
```
Or run `.\scripts\start-frontend.ps1` from the repo root. Open `http://localhost:5173`.

---

## Verification Commands & Latest Results

```powershell
# Backend tests & lint
cd backend
.\.venv\Scripts\python.exe -m pytest -v          # 49 passed, 1 warning
.\.venv\Scripts\python.exe -m ruff check app tests # All checks passed!

# Frontend typecheck, tests, build & audit
cd frontend
npm run typecheck   # exit 0
npm test            # 10 passed (2 test files)
npm run build       # exit 0
npm audit           # 0 vulnerabilities
```

---

## Documentation Index

- [Mission Control Tracker](docs/mission-control.md)
- [Initial Architecture](docs/architecture/initial-architecture.md)
- [ADR-001: Technology Stack](docs/decisions/ADR-001-technology-stack.md)
- [Risk Model & ML Policy](docs/research/risk-model-and-ml-evaluation.md)
- [Security Baseline](docs/security/security-baseline.md)
- [Final Security Audit](docs/security/final-security-audit.md)
- [Quality & Testing Report](docs/testing/quality-report.md)
- [Deployment Guide](docs/competition/deployment-guide.md)
- [NIRMAAN 2027 Presentation Outline](docs/competition/presentation-outline.md)
- [Demo Script & Backup Procedure](docs/competition/demo-script.md)

---

## Safety & Honesty Notice

SIGNALKAVACH is an advisory security tool — **not** a bank, payment gateway, or law-enforcement portal. It never asks for OTPs, UPI PINs, or banking passwords; never initiates or blocks real transactions; never automatically contacts police; and never fabricates detection confidence.
