# Mellon

Run instructions for the full monorepo. For what the project is and how it's
built, see [AGENTS.md](AGENTS.md) and [docs/](docs/).

## Prerequisites

- Node `>=22` (see `.nvmrc`)
- pnpm `9.x` (`corepack enable` to get the pinned version)
- Docker (for Postgres via `docker compose`) — or a local Postgres `>=14`

## Setup

Run from the repository root.

```bash
# 1. Install all workspace dependencies
pnpm install

# 2. Create the backend env file, then edit DATABASE_URL / JWT_SECRET
cp apps/backend/.env.example apps/backend/.env

# 3. Start Postgres (Docker container `mellon-db` on port 5432)
pnpm db:up

# 4. Generate the Prisma client (required before first build/run)
pnpm --filter backend exec prisma generate

# 5. Create the database schema by applying migrations
pnpm --filter backend exec prisma migrate dev

# 6. Start everything (shared types build + Postgres + backend + frontend)
pnpm dev
```

`pnpm dev` runs via Turbo. Its `predev` hook builds `@mellon/shared` and starts
the `db` container, so on a normal day steps 3–6 collapse to just `pnpm dev`.
Run the one-time `prisma generate` + `migrate dev` after a fresh clone or
whenever the schema changes.

Default ports:

| Service          | URL                          |
| ---------------- | ---------------------------- |
| Backend (NestJS) | http://localhost:3000        |
| Health check     | http://localhost:3000/health |
| Frontend (Vite)  | http://localhost:5173        |

## Common commands

```bash
pnpm dev            # run all apps (turbo)
pnpm build          # build all packages
pnpm test           # run all test suites
pnpm typecheck      # typecheck all packages
pnpm lint           # lint all packages
pnpm db:up          # start the Postgres container
pnpm db:down        # stop the Postgres container (data volume kept)
pnpm docker:up      # build + run the full stack in containers (db + backend + frontend)
pnpm docker:down    # stop the full container stack
```

## Run the whole stack in Docker

No host Node/pnpm needed beyond Docker:

```bash
cp apps/backend/.env.example apps/backend/.env   # secrets are read by compose
pnpm docker:up                                   # or: docker compose --profile app up --build
```

Backend on `:3000`, frontend on `:8080`. Migrations still need to be applied
against the containerized database (run `prisma migrate deploy` inside the
backend container, or `migrate dev` from the host pointed at `localhost:5432`).

Per-app run details: [apps/backend/README.md](apps/backend/README.md),
[apps/frontend/README.md](apps/frontend/README.md).
