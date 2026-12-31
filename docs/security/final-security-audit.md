# Final Security Audit Report — Mission 11

**Date:** 2026-12-31  
**Scope:** Local codebase review and automated negative testing (NOT a third-party penetration test or formal security certification).

---

## Findings & Mitigations Summary

| Area | Control Implemented | Verification | Status |
| --- | --- | --- | --- |
| A. API Security | Explicit CORS origins (wildcards rejected), `allow_credentials=False`, production docs hidden, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cache-Control: no-store` | `test_health.py`, `test_security_audit.py` | PASS |
| B. Upload Security | 5 MB size cap, extension allowlist, MIME check, magic-byte validation (PNG/JPEG/WebP/PDF), UTF-8 null-byte rejection for TXT, PIL decompression-bomb pixel cap (16 MP, 4096 px max) | `test_scanner.py`, `test_evidence.py` | PASS |
| C. Path Traversal | Display names stripped with `Path.name` & control-char sanitization; stored files use random UUID hex names checked against `root.resolve()` using exclusive open (`xb`) | `test_scanner.py`, `test_evidence.py` | PASS |
| D. SSRF | Zero outbound fetches in URL scanner (`url_parser.py` performs pure lexical parsing); loopback/private/reserved IP literals flagged; dangerous schemes (`javascript:`, `file:`, `data:`) rejected | `test_scanner.py` | PASS |
| E. SQL Injection | SQLAlchemy 2.0 ORM parameterized queries exclusively (`ilike` bound parameters) | `test_security_audit.py` (`' OR '1'='1' --`) | PASS |
| F. XSS / PDF Markup | React auto-escapes JSX (no `dangerouslySetInnerHTML`); ReportLab `Paragraph` text passes through `xml.sax.saxutils.escape()` | `test_evidence.py` (`<script>`, `<b>`, `&`) | PASS |
| G. Input Validation | Pydantic v2 strict bounds (`4000` char text, `2048` char URL, strict literals) + frontend Zod validation; returns `422` structured envelope | `test_security_audit.py`, `test_incidents.py` | PASS |
| H. Error Leakage | Global exception handlers sanitize `404`/`405`/`422`/`500` responses; internal tracebacks and secrets are never returned | `test_health.py` | PASS |
| I. Secret Management | Zero hardcoded API keys; `.env*` & `backend/storage/` & `*.db` excluded in `.gitignore`; `VITE_*` holds only public URL/prefix/timeout | Git history & `.gitignore` check | PASS |
| J. CORS | Wildcard `*` rejected at settings validation time; explicit `http://` or `https://` allowlist | `test_health.py` | PASS |
| K. Rate Limiting | In-memory thread-safe sliding-window middleware (`RATE_LIMIT_PER_MINUTE`, default `120`) returning `429` + `Retry-After` (health endpoint exempted for probes) | `test_security_audit.py` | PASS |
| L. File Storage | Immutable random UUID writes under `backend/storage/evidence/`; never executed or served directly as static HTML | `evidence_service.py` | PASS |
| M. Database Integrity | Foreign keys enforced in SQLite (`PRAGMA foreign_keys=ON`), cascade deletes, unique `reference` & `stored_filename`, Alembic migration `0001_initial_schema` | `test_incidents.py` (`alembic upgrade head`) | PASS |
| N. Prompt Injection | Evidence redacted (`sanitize_evidence_snippet`) and wrapped in `<untrusted_evidence>` delimiters; LLM cannot alter deterministic `risk_score`/`risk_level` | `test_explainability.py`, `test_security_audit.py` | PASS |
| O. AI Provider Failure | Strict Pydantic response check, timeout, HTTP error & unconfigured fallback to deterministic local explanation with honest `provider`/`ai_status` | `test_explainability.py` | PASS |
| P. Privacy | Never asks for or persists OTPs, UPI PINs, banking passwords, or card CVVs; phone/card/OTP-like digits redacted before external AI calls | Code review & `test_explainability.py` | PASS |
| Q. Dependencies | Frontend upgraded (`react-router-dom@7.18.8`, `vitest@5.1.2`, `jsdom@31.3.0`); `npm audit` reports `0 vulnerabilities` | `npm audit` | PASS |

---

## Accepted Limitations (Deferred Beyond Competition Prototype)

1. **Authentication & Multi-User Authorization:** Prototype operates under an explicitly labelled `local-demo-profile`. Multi-user production deployment requires JWT/session authentication, RBAC, and tenant isolation on scans/incidents/evidence.
2. **Single-Process Rate Limiter:** `InMemoryRateLimiter` resets on restart and is not shared across multiple worker processes. Use edge/WAF rate limiting or Redis in production.
3. **CSP Header at Edge:** Configure a strict `Content-Security-Policy` header on the production reverse proxy / Vercel config (see `docs/competition/deployment-guide.md`).
4. **No Formal External Penetration Test:** Automated negative tests cover key OWASP failure modes, not a full third-party audit.
5. **Evidence Integrity Scope:** SHA-256 hashing detects post-upload tampering relative to the recorded digest only; it does not prove original sender identity or legal chain of custody.
6. **Python Dependency CVE Scanner:** `pip-audit` was not installed to stay lightweight; review Python dependencies periodically before hosted deployment.
