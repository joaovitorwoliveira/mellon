# Mellon

Mellon is a planning workspace for software projects — markdown docs, BlockNote
notes, and visual canvases side by side in an infinitely nestable folder tree.
Teams collaborate in real time over WebSocket, link documents with wiki-links and
backlinks, and run a staged AI kickoff (Brainstorm → Grill → Spec → Diagram) that
materializes specs and diagram canvases from chat.

**Live demo:** [https://mellonapp.up.railway.app/](https://mellonapp.up.railway.app/)

## What it does

- **File tree** — create, rename, move, and nest `.md`, `.note` (BlockNote
  WYSIWYG), and `.canvas` (Excalidraw) files; import and export folders
- **Editors** — markdown source / split / preview, BlockNote notes, lazy-loaded
  canvas with debounced autosave and a curated system-design library
- **Real-time collaboration** — passive sync with optimistic locking for docs;
  server-authoritative live sessions for canvas; presence and conflict UX
- **Wiki-links & backlinks** — `[[` picker and `mellon://file/<id>` links indexed
  for backlinks across the workspace
- **Workspaces** — multi-tenant with `OWNER` / `MEMBER` / `GUEST` roles, invites,
  and a starter kit on create
- **Assistant** — SSE-streamed chat with explicit `@mention` context, staged
  kickoff skills, and materialize actions for markdown docs and diagram IR → canvas

Deeper product and architecture notes live under [docs/](docs/) and
[AGENTS.md](AGENTS.md).

## Stack

- **Monorepo:** pnpm workspaces + Turborepo
- **Backend:** NestJS, Prisma 7 (Postgres), JWT auth (email/password + GitHub
  OAuth), Brevo transactional email, S3-compatible object storage (MinIO locally,
  R2 in production), `socket.io` realtime, Moonshot / Kimi LLM proxy with plan
  quotas and rate limits
- **Frontend:** Vite, React 19, React Router, TanStack Query, Zustand, Tailwind
  v4, typed i18n (`en` + `pt-BR`)
- **Shared:** `@mellon/shared` — API contract types, email templates, assistant
  skill catalogue, diagram IR parse/validate/convert helpers

Mellon is not a commercial product — it ships as a
[free, public portfolio project](docs/ROADMAP.md#direction-change-2026-07-21);
see the roadmap for why development stopped.

## Screenshots

![File tree with markdown editor](docs/assets/portfolio-tree-editor.png)

File tree with a markdown editor open.

![Excalidraw canvas with assistant panel](docs/assets/portfolio-canvas.png)

Excalidraw canvas with the assistant panel visible on the right.

![Markdown source and preview](docs/assets/portfolio-markdown-preview.png)

Markdown source and preview while editing project docs in the product.

## Running locally

Run from the repository root.

### Prerequisites

- Node `>=22` (see `.nvmrc`)
- pnpm `9.x` (`corepack enable` to get the pinned version)
- Docker (for Postgres + MinIO via `docker compose`) — or local Postgres `>=14`

### Setup

```bash
# 1. Install all workspace dependencies
pnpm install

# 2. Create the backend env file, then edit DATABASE_URL / JWT_SECRET
#    (optional: MOONSHOT_API_KEY to enable the in-product assistant)
cp apps/backend/.env.example apps/backend/.env

# 3. Start Postgres + MinIO (Docker containers on ports 5432 / 9000)
pnpm db:up

# 4. Generate the Prisma client (required before first build/run)
pnpm --filter backend exec prisma generate

# 5. Create the database schema by applying migrations
pnpm --filter backend exec prisma migrate dev

# 6. Start everything (shared types build + Postgres + backend + frontend)
pnpm dev
```

`pnpm dev` runs via Turbo. Its `predev` hook builds `@mellon/shared` and starts
the `db` and `minio` containers, so on a normal day steps 3–6 collapse to just `pnpm dev`.
Run the one-time `prisma generate` + `migrate dev` after a fresh clone or
whenever the schema changes.

Default ports:

| Service          | URL                          |
| ---------------- | ---------------------------- |
| Backend (NestJS) | http://localhost:3000        |
| Health check     | http://localhost:3000/health |
| Frontend (Vite)  | http://localhost:5173        |

### Common commands

```bash
pnpm docker:dev      # build + start full stack (db + backend + frontend) in containers
pnpm docker:down     # stop the full stack (data volume kept)

pnpm dev             # host dev: turbo + Postgres + MinIO containers
pnpm build           # build all packages
pnpm test            # run all test suites
pnpm typecheck       # typecheck all packages
pnpm lint            # format (Prettier) + lint/fix (ESLint) all packages
pnpm format          # format only (Prettier)
pnpm db:up           # Postgres + MinIO (for host dev)
pnpm db:down         # stop the Postgres container only
pnpm db:seed         # run the seed script (against whichever DATABASE_URL is active)
pnpm db:reset        # wipe DB, re-apply migrations, run seed (no prompt)
pnpm dbcd            # alias for db:reset — fresh DB + demo data in one shot
```

Prisma lives under `apps/backend/prisma/` — run reset/seed from the repo root
with the `pnpm` scripts above, not bare `npx prisma …` at the monorepo root.

### Run the whole stack in Docker

One command to start, one to stop. This is a hot-reload dev mode — `apps/backend`,
`apps/frontend`, and `packages/shared` are bind-mounted into their containers, so
code edits apply instantly (Nest recompiles + restarts, Vite HMRs) with no rebuild:

```bash
pnpm docker:dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:3000
- Postgres: `localhost:5432` — user `postgres`, password `postgres`, database `mellon`
- MinIO: `localhost:9000` (API) / `localhost:9001` (console) — user `minioadmin`

The backend container runs `prisma migrate deploy` on every start, so the schema
is always up to date after a container restart — a new migration doesn't need a
rebuild, just `docker compose restart backend`. A rebuild (`pnpm docker:dev` again)
is only needed after adding a new dependency or editing a `Dockerfile*`.

Seeding is manual — Postgres is exposed on `localhost:5432`,
so from the host (with `apps/backend/.env` pointed at it, as in `.env.example`) run
`pnpm db:seed` or `pnpm dbcd` for a full wipe + fresh demo data.

**Local seed data** (Docker/host dev only — not production credentials):

| Email              | Password    |
| ------------------ | ----------- |
| `admin@mellon.dev` | `admin1234` |
| `demo@mellon.dev`  | `demo1234`  |
| `alex@mellon.dev`  | `alex1234`  |

```bash
pnpm docker:down
```

Stops db, backend, and frontend together. Data stays in the `mellon-db-data` volume.

To build and run the production images instead (nginx-served static frontend,
compiled backend, no hot reload — useful before an actual deploy), skip the dev
override: `docker compose --profile app up --build` / `docker compose --profile app down`.
Production Postgres (e.g. Supabase) is wired via deploy env vars — see
`apps/backend/.env.example`.

Per-app run details: [apps/backend/README.md](apps/backend/README.md),
[apps/frontend/README.md](apps/frontend/README.md).
