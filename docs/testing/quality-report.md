# Quality & Testing Report — Mission 11

**Date:** 2026-12-31  
**Environment:** Windows 11 · Python `3.12.10` · Node `v24.19.0` · npm `11.17.0`

---

## Automated Verification Results

| Check | Tool / Command | Result |
| --- | --- | --- |
| Backend Unit, Integration, E2E & Security Tests | `.\.venv\Scripts\python.exe -m pytest -v` | **49 passed, 1 warning (6.41s)** |
| Backend Linting (errors, imports, bugbear, pyupgrade) | `.\.venv\Scripts\python.exe -m ruff check app tests` | Verified post-config (results recorded in M11 log) |
| Frontend Type Checking | `npm run typecheck` (`tsc -b --noEmit`) | **Exit 0 (strict mode)** |
| Frontend Unit & Component Tests | `npm test` (`vitest run`) | **10 passed (2 test files)** |
| Frontend Production Build | `npm run build` (`tsc -b && vite build`) | **Exit 0 (`385.35 kB`, gzip `115.79 kB`)** |
| Frontend Dependency Audit | `npm audit` | **`0 vulnerabilities`** |
| Alembic Migration Test | `alembic upgrade head` (via `test_incidents.py`) | **Exit 0 (7 tables created cleanly)** |

---

## Tooling Honesty Notes

- **ESLint:** Not installed in the repository to keep the 8 GB RAM Windows setup lightweight. TypeScript strict compiler checks (`strict`, `noUnusedLocals`, `noUnusedParameters`, `noUncheckedIndexedAccess`) + Vitest + React Testing Library cover frontend static and behavioral verification.
- **Starlette TestClient Warning:** `pytest` emits 1 upstream `StarletteDeprecationWarning` recommending `httpx2` instead of `httpx`. `httpx` is retained per the project specification.
- **Rollup Warning (Zod v4):** `vite build` prints two harmless upstream annotation warnings inside `node_modules/zod/v4/core/*`; build succeeds with zero errors.
- **Tesseract OCR:** Not installed on the host workstation; screenshot scanning reports `ocr_status: "unavailable"` honestly without fabricating text.
- **Anthropic Claude API:** `ANTHROPIC_API_KEY` is unset on the host workstation; live API calls were not run. All Claude success/error/timeout/malformed-JSON paths were tested via `httpx.MockTransport` and fall back honestly to `local-fallback`.

---

## Test Breakdown (`backend/tests/`)

- `test_health.py` (9 tests): liveness contract, security headers, 404/405/500 structured errors, CORS allow/deny, wildcard rejection, prod docs disabled, custom prefix, SQLite engine check.
- `test_scanner.py` (9 tests): text normalization, zero-width stripping, UPI extraction, SSRF loopback/private IP detection, credential redaction, punycode, shortener, unsafe scheme rejection, real OpenCV QR decoding from generated PNG, spoofed image signature & oversized upload rejection, honest OCR status.
- `test_rules.py` (8 tests): all 10 required categories, electricity scam detection, collect-request lure, defensive OTP/PIN negation guard, benign message zero findings, URL IP/userinfo rules, remote-access app lure, QR lure vs neutral QR.
- `test_risk.py` (5 tests): boundary classifications (`0/24/25/49/50/74/75/100`), deterministic scoring & `is_probability=False`, deduplication & category caps, single LOW/MEDIUM cap safeguard, zero-indicator disclaimer.
- `test_explainability.py` (5 tests): unconfigured local fallback, PII & delimiter sanitization, mocked valid Claude JSON, malformed JSON fallback, timeout & HTTP 503 fallback.
- `test_incidents.py` (4 tests): scan persistence + dashboard summary, incident CRUD + timeline, invalid status/scan rejection, live `alembic upgrade head`.
- `test_evidence.py` (3 tests): reproducible SHA-256 + XSS/XML-safe ReportLab PDF generation, spoofed PDF/EXE rejection, 404 handling.
- `test_e2e_workflow.py` (1 test): complete Detect → Explain → Persist → Incident → Evidence SHA-256 → Status Update → PDF Report → Dashboard Summary journey.
- `test_security_audit.py` (5 tests): SQL injection parameterization, prompt-injection score immutability, oversized/empty `422` validation, sliding-window `429` rate limiter (health exempted), `Permissions-Policy` header check.
