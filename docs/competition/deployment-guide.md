# Deployment Guide — SIGNALKAVACH

**Current Deployment Status:** Prepared (`vercel.json`, `render.yaml`), **not yet deployed to live cloud** because no external Vercel/Render/PostgreSQL credentials were supplied in this workspace.

---

## Architecture

- **Frontend:** Vercel (`frontend/`), built with Vite (`npm run build`), routed via `frontend/vercel.json`.
- **Backend:** Render Web Service (`backend/`), blueprint in `render.yaml`.
- **Database:** Managed PostgreSQL via `DATABASE_URL` (install `psycopg[binary]` before switching from SQLite).

---

## Environment Variables

### Frontend (Vercel — Public Only)
| Variable | Example |
| --- | --- |
| `VITE_API_BASE_URL` | `https://signalkavach-api.onrender.com` |
| `VITE_API_PREFIX` | `/api/v1` |
| `VITE_API_TIMEOUT_MS` | `8000` |

### Backend (Render — Secrets Set in Dashboard)
| Variable | Value / Notes |
| --- | --- |
| `APP_ENV` | `production` (hides `/docs` & `/redoc`) |
| `CORS_ORIGINS` | `https://<your-frontend-domain>.vercel.app` (no wildcards) |
| `DATABASE_URL` | `postgresql+psycopg://...` |
| `ANTHROPIC_API_KEY` | Optional; omit to keep deterministic local fallback |
| `EVIDENCE_STORAGE_DIR` | Persistent disk path (e.g., `/var/data/evidence`) |

---

## Pre-Deployment Checklist

1. Attach a persistent disk on Render (or migrate evidence blobs to object storage such as S3/R2) so evidence files survive restarts.
2. Add a strict `Content-Security-Policy` header in `vercel.json` restricting `connect-src` to your backend HTTPS origin.
3. Add authentication/authorization before exposing multi-user incident records publicly.
4. Run `alembic upgrade head` against PostgreSQL and verify `GET /api/v1/health` returns `200 OK`.
