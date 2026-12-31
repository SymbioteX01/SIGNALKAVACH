# Security Baseline — Mission 01

This document records the baseline security controls established during repository initialization and the known gaps deferred to future missions.

---

## 1. Secret Management

- No API keys, tokens, passwords, or production credentials are hardcoded in source code.
- `.env` and `.env.*` files are excluded in `.gitignore`, with only `.env.example` committed as a safe template.
- Frontend variables use Vite's `VITE_*` prefix strictly for public non-secret settings (`VITE_API_BASE_URL`, `VITE_API_PREFIX`, `VITE_API_TIMEOUT_MS`).
- Future external AI or third-party secrets must live exclusively in backend environment variables and be accessed server-side.

---

## 2. CORS Configuration

- Cross-Origin Resource Sharing is configured in `backend/app/core/config.py` and applied via `CORSMiddleware` in `app/main.py`.
- Allowed origins must be explicit `http://` or `https://` origins passed via `CORS_ORIGINS`.
- Wildcard origins (`*`) are rejected by Pydantic validation in all environments.
- `allow_credentials` is set to `False` until session/cookie authentication is deliberately designed.
- `allow_methods` is restricted to least privilege (`GET`, `OPTIONS`) for Mission 01; it should be expanded explicitly when write endpoints are added.

---

## 3. API Error Handling & Hardening

- Global handlers in `backend/app/core/errors.py` convert HTTP errors, validation errors, and unhandled exceptions into a structured JSON envelope: `{"error": {"code": "...", "message": "..."}}`.
- Unhandled server exceptions never expose stack traces, internal file paths, environment variables, or raw exception messages to HTTP clients.
- Interactive OpenAPI documentation (`/docs`, `/redoc`, and OpenAPI JSON) is automatically disabled when `APP_ENV=production`.
- Baseline HTTP response headers are applied to every response:
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: no-referrer`
  - `Cache-Control: no-store` on `/api/v1/*` routes

---

## 4. Logging & Privacy Principles

- Application startup/shutdown logs record only service name, version, and environment label — never configuration dumps, secrets, or database connection strings.
- Unhandled error logs record HTTP method, path, and exception class name without logging request bodies or raw tokens.
- SIGNALKAVACH never asks for, collects, or stores OTPs, UPI PINs, bank passwords, or payment credentials.
- No real payment transactions are initiated or intercepted.

---

## 5. Initial Security Limitations (Deferred)

The following controls are intentionally deferred beyond Mission 01:
- User authentication, authorization, and session management.
- Rate limiting and abuse protection (essential before exposing analysis or AI endpoints).
- Content Security Policy (CSP) header configuration at the deployment/reverse-proxy layer.
- Input sanitization, safe URL parsing without outbound fetching (SSRF protection), and upload validation for future message/QR/OCR analysis endpoints.
- Audit logging and encrypted-at-rest storage for future incident records.
- Dependency vulnerability scanning in CI.
