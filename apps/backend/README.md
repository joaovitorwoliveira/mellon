# Mellon — Backend

Run instructions for the NestJS API. For module layout and coding rules see
[CONVENTIONS.md](CONVENTIONS.md); for the broader project see the
[root README](../../README.md).

## Prerequisites

- Node `>=22`, pnpm `9.x`
- A running Postgres reachable via `DATABASE_URL`, plus MinIO for object storage
  (use `pnpm db:up` from the repo root to start both Docker containers)

## Environment

Copy the example file and fill it in. `.env` is never committed.

```bash
cp .env.example .env
```

| Variable         | Required | Default | Notes                                         |
| ---------------- | -------- | ------- | --------------------------------------------- |
| `DATABASE_URL`   | yes      | —       | Postgres connection string (Prisma + runtime) |
| `JWT_SECRET`     | yes      | —       | Signing secret for auth tokens                |
| `JWT_EXPIRES_IN` | no       | `7d`    | Token lifetime (e.g. `3600s`, `7d`)           |
| `PORT`           | no       | `3000`  | HTTP port                                     |
| `S3_ENDPOINT`    | yes*     | —       | S3 API URL (`http://localhost:9000` for MinIO) |
| `S3_PUBLIC_ENDPOINT` | no   | —       | Browser-facing S3 URL; set when backend runs in Docker (`http://localhost:9000`) |
| `S3_REGION`      | no       | `us-east-1` | AWS region string                         |
| `S3_BUCKET`      | no       | `mellon` | Bucket name                                  |
| `S3_ACCESS_KEY`  | yes*     | —       | MinIO/AWS access key                          |
| `S3_SECRET_KEY`  | yes*     | —       | MinIO/AWS secret key                          |
| `S3_FORCE_PATH_STYLE` | no  | `true`  | `true` for MinIO; `false` for AWS S3          |

\* Required for avatar and canvas asset uploads. Copy from `.env.example`.

Both the Prisma CLI (via `prisma.config.ts`, which loads `dotenv`) and the
running app read `DATABASE_URL` from this `.env`.

## Database & Prisma

Prisma 7 with the `pg` driver adapter. The connection URL lives in `.env` /
`prisma.config.ts` (not in `schema.prisma`). Run from `apps/backend` (or prefix
with `pnpm --filter backend exec` from the repo root):

```bash
pnpm exec prisma generate        # typed client (after install, after schema edits)
pnpm exec prisma migrate dev     # apply migrations + sync schema (development)
pnpm exec prisma migrate deploy  # apply existing migrations (CI / production)
pnpm exec prisma studio          # inspect data in a browser UI
pnpm seed                        # idempotent seed (dev admin + sample tree)
```

A fresh clone needs `prisma generate` + `prisma migrate dev` once before the app
will build and boot.

## Run

```bash
pnpm dev          # nest start --watch (hot reload) — default for development
pnpm start        # nest start (no watch)
pnpm build        # nest build -> dist/
pnpm start:prod   # node dist/main (after build)
```

The API serves on `http://localhost:3000`. Smoke-test it:

```bash
curl http://localhost:3000/health   # { "status": "ok", "db": "up", ... }
```

## Tests

```bash
pnpm test         # unit tests (Jest) — no database needed
pnpm test:watch   # unit tests in watch mode
pnpm test:cov     # unit tests with coverage
pnpm test:e2e     # e2e tests — boot the real app, REQUIRES a running database
```

e2e specs (`*.e2e-spec.ts`) boot the real Nest app against the database and clean
up after themselves. Make sure Postgres is up (`pnpm db:up`) and migrations are
applied before running `pnpm test:e2e`.

## Quality

```bash
pnpm typecheck    # tsc --noEmit
pnpm lint         # eslint --fix
pnpm format       # prettier --write
```
