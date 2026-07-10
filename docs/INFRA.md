# Mellon — Infrastructure

Living reference for how Mellon runs in production today. Intended to grow as we
investigate performance ([ROADMAP.md](ROADMAP.md) — Slice 27).

## Overview

| Piece               | Provider                 | Role                                        |
| ------------------- | ------------------------ | ------------------------------------------- |
| Database            | Railway (PostgreSQL)     | Primary data store (Prisma 7 + pg adapter)  |
| Backend API         | Railway (Docker)         | NestJS REST + `socket.io` realtime          |
| Frontend SPA        | Railway (Docker + nginx) | Static Vite build served on port 80         |
| Object storage      | Cloudflare R2            | Avatars + canvas assets (S3-compatible API) |
| Transactional email | Brevo                    | Verification, invites, password flows       |
| OAuth               | GitHub OAuth App         | Social login                                |

**TLS / domains:** Railway-generated subdomains (`.up.railway.app`), HTTPS
automatic. No custom domain yet.

**Rough cost:** ~$5/month on Railway + Cloudflare R2 free tier.

## Topology

```
                         ┌─────────────────────────────────────┐
                         │           Cloudflare R2             │
                         │         bucket: mellon              │
                         │   (presigned PUT/GET from browser)  │
                         └──────────────▲──────────────────────┘
                                        │ S3 API
┌──────────────┐   REST + WebSocket     │
│   Browser    │◄──────────────────────┼──────────────────────┐
└──────┬───────┘                        │                      │
       │ HTTPS                          │                      │
       ▼                                ▼                      │
┌──────────────────┐            ┌──────────────────┐           │
│ Frontend (nginx) │            │ Backend (NestJS) │───────────┘
│ Railway :80      │            │ Railway :PORT    │
│ mellonapp.*      │            │ mellon-production.* │
└──────────────────┘            └────────┬─────────┘
                                         │
                                         │ DATABASE_URL
                                         ▼
                                ┌──────────────────┐
                                │ Postgres         │
                                │ Railway managed  │
                                └──────────────────┘

External (not hosted by us):
  Brevo API  ← backend (transactional mail)
  GitHub     ← OAuth redirect via backend callback URL
```

## Railway project

One Railway project, repo connected via GitHub. Four logical pieces:

1. **PostgreSQL** — managed database service; backend references it with
   `${{Postgres.DATABASE_URL}}`.
2. **Backend** — built from `apps/backend/Dockerfile` (monorepo root context).
3. **Frontend** — built from `apps/frontend/Dockerfile` (monorepo root context).

Config-as-code lives in:

- [apps/backend/railway.toml](../apps/backend/railway.toml) — Dockerfile path,
  watch patterns, health check on `/health`, restart on failure.
- [apps/frontend/railway.toml](../apps/frontend/railway.toml) — Dockerfile path,
  watch patterns, restart on failure.

Both services use **Root Directory = `/`** (monorepo root), not the app subfolder.

### Public URLs (current)

| Service  | URL                                        |
| -------- | ------------------------------------------ |
| Frontend | `https://mellonapp.up.railway.app`         |
| Backend  | `https://mellon-production.up.railway.app` |

These two URLs are cross-linked in env vars — generate Railway domains for
backend and frontend **before** filling `FRONTEND_URL`, `VITE_API_URL`, and
`GITHUB_CALLBACK_URL`.

## Build & deploy

### Backend image

[apps/backend/Dockerfile](../apps/backend/Dockerfile):

1. `pnpm install --frozen-lockfile` at monorepo root.
2. Build `@mellon/shared`, `prisma generate`, NestJS `build`.
3. **Start command:** `prisma migrate deploy` then `node dist/main.js`.

Migrations run automatically on every deploy/restart — no manual migration step.

The backend listens on `process.env.PORT` (injected by Railway; do **not** set
`PORT` in Railway vars).

Health check: `GET /health` (configured in `railway.toml`).

### Frontend image

[apps/frontend/Dockerfile](../apps/frontend/Dockerfile):

1. Build-time `ARG VITE_API_URL` is baked into the static bundle.
2. Runtime: nginx on **port 80** — Railway target port must be **80**.

In production, `VITE_API_URL` points to the **public backend URL**. The SPA
calls the API and `socket.io` directly at that origin. The nginx `/api` and
`/socket.io` proxy blocks in [apps/frontend/nginx.conf](../apps/frontend/nginx.conf)
exist for local docker-compose only; they are unused on Railway.

**Important:** changing `VITE_API_URL` requires a **frontend rebuild**, not just
a var change at runtime.

## Cloudflare R2

Bucket name: **`mellon`**.

The backend uses the same S3 env var names everywhere (MinIO locally, R2 in prod):

| Variable                          | Production value                                     |
| --------------------------------- | ---------------------------------------------------- |
| `S3_ENDPOINT`                     | `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`      |
| `S3_PUBLIC_ENDPOINT`              | same as `S3_ENDPOINT` (presigned URLs use this host) |
| `S3_REGION`                       | `auto`                                               |
| `S3_BUCKET`                       | `mellon`                                             |
| `S3_FORCE_PATH_STYLE`             | `true`                                               |
| `S3_ACCESS_KEY` / `S3_SECRET_KEY` | R2 API token (Object Read & Write, bucket scope)     |

**CORS policy** on the bucket must allow the frontend origin with `GET`, `PUT`,
`HEAD`. Without it, browser uploads (avatar, canvas assets) fail silently.

Validate credentials server-side: `pnpm s3:smoke` (see
[apps/backend/scripts/s3-smoke-test.mjs](../apps/backend/scripts/s3-smoke-test.mjs)).

Postgres stores object **keys** only; the API returns presigned GET URLs on read.

## Third-party services

### Brevo (email)

Required for verification, workspace invites, password reset, and email-change
flows. Backend vars: `BREVO_API_KEY`, `MAIL_FROM_EMAIL`, `MAIL_FROM_NAME`,
`FEEDBACK_TO_EMAIL`.

Sender is currently a verified individual address (no custom domain yet).

### GitHub OAuth

OAuth App settings:

| Field                      | Value                            |
| -------------------------- | -------------------------------- |
| Homepage URL               | frontend public URL              |
| Authorization callback URL | `{backend}/auth/github/callback` |

Backend vars: `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_CALLBACK_URL`.

## Environment variables

Canonical templates:

- Backend local: [apps/backend/.env.example](../apps/backend/.env.example)
- Backend production reference: [apps/backend/.env.production](../apps/backend/.env.production)
  (paste into Railway Raw Editor — **never commit real secrets**)

### Backend (Railway)

| Variable                                       | Notes                                                   |
| ---------------------------------------------- | ------------------------------------------------------- |
| `DATABASE_URL`                                 | `${{Postgres.DATABASE_URL}}`                            |
| `JWT_SECRET`                                   | strong random (`openssl rand -base64 48`)               |
| `JWT_EXPIRES_IN`                               | `1d`                                                    |
| `FRONTEND_URL`                                 | frontend origin, no trailing slash (CORS + email links) |
| `S3_*`                                         | R2 credentials (see above)                              |
| `GITHUB_*`                                     | OAuth app                                               |
| `BREVO_API_KEY`, `MAIL_*`, `FEEDBACK_TO_EMAIL` | email                                                   |
| `PORT`                                         | **do not set** — Railway injects                        |

### Frontend (Railway build)

| Variable       | Notes                           |
| -------------- | ------------------------------- |
| `VITE_API_URL` | public backend URL (build-time) |

## Production bootstrap

After first deploy + migrations, an admin user can be seeded manually with
[apps/backend/prisma/seed-production.ts](../apps/backend/prisma/seed-production.ts):

```bash
SEED_ADMIN_PASSWORD='…' pnpm --filter backend exec tsx prisma/seed-production.ts
```

Requires `DATABASE_URL` pointing at the production database. Optional
`SEED_ADMIN_EMAIL` (defaults to `admin@mellon.dev`).

## Local development (contrast)

Production is **not** docker-compose. Local dev uses:

- [docker-compose.yml](../docker-compose.yml) — Postgres + MinIO (and optional
  `app` profile for full containerized stack).
- Host `pnpm dev` with MinIO/Postgres in Docker.

| Concern        | Local                                   | Production                                 |
| -------------- | --------------------------------------- | ------------------------------------------ |
| Database       | Docker Postgres                         | Railway Postgres                           |
| Object storage | MinIO (`localhost:9000`)                | Cloudflare R2                              |
| API base URL   | `http://localhost:3000` or `/api` proxy | absolute backend URL                       |
| Migrations     | `prisma migrate dev`                    | `prisma migrate deploy` on container start |

## Architectural constraints (relevant to perf)

From [ARCHITECTURE.md](ARCHITECTURE.md):

- **Single backend instance assumed.** `RealtimeService` fans out `socket.io`
  events in-process — no Redis pub/sub. Horizontal scaling would need a follow-up.
- **Direct browser ↔ R2 uploads** via presigned URLs (backend not in the hot path
  for file bytes, but still issues presigns per upload).
- **Postgres recursive CTE** for tree reads — fine at current scale; worth
  profiling if mutations feel slow.

## Known gotchas

- Generate Railway domains before setting cross-referencing env vars.
- `VITE_API_URL` is build-time — backend URL changes need a frontend redeploy.
- R2 CORS `AllowedOrigins` must match the frontend URL exactly.
- Frontend Railway service target port = **80**.
- Do not set `PORT` on the backend service.
- Railway Postgres uses a direct connection string — no `DIRECT_URL` / pooler
  split required today.

## Open questions (Slice 27)

Investigation into file/folder mutation latency (especially from Brazil to Railway US):

- [x] Whether mutation slowness is API, DB, or post-mutation realtime/cache work — **mostly
      frontend refetch amplification** (2 extra `GET /folders` + `GET /files` per action after
      every mutation) plus **`GET /files` reading full JSONB `content`** from Postgres, on top of
      Brazil↔US RTT (~150ms each way). Backend mutations themselves are already lean.
- [x] Frontend TanStack Query invalidation / refetch patterns after tree mutations — **fixed**:
      direct `setQueryData` cache patches from mutation responses (no post-mutation tree refetch).
- [x] `GET /files` payload — **fixed**: list query omits `content`.
- [x] Workspace guard DB round trips — **fixed**: three independent lookups run in parallel.
- [ ] End-to-end timing: browser → Railway backend → Postgres (p50/p95).
- [ ] Railway region vs. user region; cold starts after idle.
- [ ] Postgres connection setup cost per request (Prisma + pg adapter).
- [ ] R2 presign latency impact on create flows that touch storage.

**Residual (documented, not actioned):** each mutation still waits ~1 RTT for its own HTTP
response. Railway has **no South America region**; getting closer to Brazilian users would
require a provider with a São Paulo region (e.g. AWS `sa-east-1`). See Future upgrade paths.

## Future upgrade paths (not planned yet)

- **Custom domain** on Railway (free to configure).
- **Move off Railway** to a VPS if cost/limits bite — repo already has
  `docker-compose.yml` + Dockerfiles for single-host deploy.
- **Deploy backend + Postgres closer to users** (e.g. AWS `sa-east-1` / São Paulo) to cut
  transatlantic RTT for Brazilian users.
- **Redis** for `socket.io` adapter if the backend scales beyond one instance.
- **Connection pooler** (e.g. PgBouncer) if Postgres connection count becomes an
  issue.
