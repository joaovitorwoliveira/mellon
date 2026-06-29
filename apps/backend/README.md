# Mellon — Backend

NestJS + Prisma + Postgres REST API. Auth (JWT) and the Folder + File APIs.

For the module layout and coding rules, see [CONVENTIONS.md](CONVENTIONS.md).
For the broader project setup, see the [root README](../../README.md).

## Prerequisites

- Node `>=22`, pnpm `9.x`
- A running Postgres reachable via `DATABASE_URL` (use `pnpm db:up` from the repo
  root to start the bundled Docker container `mellon-db`)

## Environment

Copy the example file and fill it in. `.env` is never committed.

```bash
cp .env.example .env
```

| Variable         | Required | Default                  | Notes                                            |
| ---------------- | -------- | ------------------------ | ------------------------------------------------ |
| `DATABASE_URL`   | yes      | —                        | Postgres connection string (Prisma + runtime)    |
| `JWT_SECRET`     | yes      | —                        | Signing secret for auth tokens                   |
| `JWT_EXPIRES_IN` | no       | `7d`                     | Token lifetime (e.g. `3600s`, `7d`)              |
| `PORT`           | no       | `3000`                   | HTTP port                                         |

Both the Prisma CLI (via `prisma.config.ts`, which loads `dotenv`) and the
running app read `DATABASE_URL` from this `.env`.

## Database & Prisma

Prisma 7 with the `pg` driver adapter. The connection URL lives in `.env` /
`prisma.config.ts` (not in `schema.prisma`). Run these from `apps/backend`
(or prefix with `pnpm --filter backend exec` from the repo root):

```bash
# Generate the typed client (run after install and after editing schema.prisma)
pnpm exec prisma generate

# Apply migrations and create/sync the schema in development
pnpm exec prisma migrate dev

# Apply existing migrations without generating new ones (CI / production)
pnpm exec prisma migrate deploy

# Inspect data in a browser UI
pnpm exec prisma studio
```

A fresh clone needs `prisma generate` + `prisma migrate dev` once before the
app will build and boot.

## Run

```bash
pnpm dev          # nest start --watch (hot reload) — default for development
pnpm start        # nest start (no watch)
pnpm build        # nest build  -> dist/
pnpm start:prod   # node dist/main  (after build)
```

The API serves on `http://localhost:3000`. Smoke-test it:

```bash
curl http://localhost:3000/health         # { "status": "ok", "db": "up", ... }
```

### Auth quickstart

```bash
# register -> returns { accessToken, user }
curl -X POST http://localhost:3000/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"email":"me@example.com","password":"supersecret"}'

# use the token on protected routes
curl http://localhost:3000/folders -H "Authorization: Bearer <accessToken>"
```

## Tests

```bash
pnpm test         # unit tests (Jest) — no database needed
pnpm test:watch   # unit tests in watch mode
pnpm test:cov     # unit tests with coverage
pnpm test:e2e     # e2e tests — boot the real app, REQUIRES a running database
```

Unit specs live in a `tests/` folder beside the code they cover; e2e specs
(`*.e2e-spec.ts`) boot the real Nest app against the database and clean up after
themselves. Make sure Postgres is up (`pnpm db:up`) and migrations are applied
before running `pnpm test:e2e`.

## Quality

```bash
pnpm typecheck    # tsc --noEmit
pnpm lint         # eslint --fix
pnpm format       # prettier --write
```

## API surface

All routes except `/health` and `/auth/*` register/login require a
`Authorization: Bearer <token>` header and are owner-scoped.

| Method   | Route                       | Purpose                                  |
| -------- | --------------------------- | ---------------------------------------- |
| GET      | `/health`                   | Liveness + database check                |
| POST     | `/auth/register`            | Create account, return token             |
| POST     | `/auth/login`               | Log in, return token                     |
| GET      | `/auth/me`                  | Current user                             |
| POST     | `/folders`                  | Create folder                            |
| GET      | `/folders`                  | List folders                             |
| GET      | `/folders/:id`              | Get one folder                           |
| GET      | `/folders/:id/tree`         | Nested subtree (recursive)               |
| GET      | `/folders/:id/breadcrumb`   | Ancestor chain, root-first               |
| PATCH    | `/folders/:id`              | Rename / reorder                         |
| PATCH    | `/folders/:id/move`         | Move (rejects cycles)                    |
| DELETE   | `/folders/:id`              | Delete (cascades children + files)       |
| POST     | `/files`                    | Create file                              |
| GET      | `/files?folderId=`          | List files (optionally by folder)        |
| GET      | `/files/:id`                | Get file with content                    |
| PATCH    | `/files/:id`                | Rename / reorder                         |
| PATCH    | `/files/:id/move`           | Move to a folder / root                  |
| PATCH    | `/files/:id/content`        | Replace content (autosave)               |
| DELETE   | `/files/:id`                | Delete file                              |
