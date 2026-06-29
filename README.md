# Mellon

A minimalist, dark-first personal knowledge workspace for developers. Infinite
folder nesting, three independent file types (`.md`, `.txt`, `canvas`).
Single-player in v1.

> Status: **Backend v1 in place.** Slices 0–4 done — data core, auth, and the
> Folder + File REST APIs. Frontend is still mocked. See
> [docs/roadmap.md](docs/roadmap.md).

## Monorepo layout

```
mellon/
├── apps/
│   ├── backend/      # NestJS + Prisma + Postgres (REST API)
│   └── frontend/     # Vite + React + React Router (SPA)
├── packages/
│   └── shared/       # shared TS types (API contracts)
├── docs/             # specs (read these first)
└── turbo.json, pnpm-workspace.yaml, tsconfig.base.json
```

## Stack

Vite · React · React Router · TanStack Query · Zustand · TipTap · Excalidraw ·
NestJS · Prisma · Postgres · JWT auth. Rationale in
[docs/architecture.md](docs/architecture.md).

## Prerequisites

- Node `>=22` (see `.nvmrc`)
- pnpm `9.x` (`corepack enable` to get the pinned version)
- Docker (for Postgres via `docker compose`) — or a local Postgres `>=14`

## Getting started

Run these from the repository root.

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
the `db` container automatically, so steps 3–6 on a normal day collapse to just
`pnpm dev` (run the one-time `prisma generate` + `migrate dev` after a fresh
clone or whenever the schema changes).

Default ports:

| Service          | URL                            |
| ---------------- | ------------------------------ |
| Backend (NestJS) | http://localhost:3000          |
| Health check     | http://localhost:3000/health   |
| Frontend (Vite)  | http://localhost:5173          |

Verify the backend + database are up:

```bash
curl http://localhost:3000/health      # -> { "status": "ok", "db": "up", ... }
```

Backend-specific details (env vars, Prisma commands, tests, module layout) live
in [apps/backend/README.md](apps/backend/README.md).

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

## Docs

- [overview.md](docs/overview.md) — vision, scope, out of scope
- [architecture.md](docs/architecture.md) — stack, decisions, data flow
- [data-model.md](docs/data-model.md) — entities, tree, content persistence
- [roadmap.md](docs/roadmap.md) — delivery slices
