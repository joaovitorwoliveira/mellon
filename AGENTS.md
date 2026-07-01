# Mellon — Agent Guide

Mellon is a personal knowledge workspace: a single user organizes their own
files in an infinitely nestable folder tree. File types are `.md` (markdown),
`.txt` (plain text), and `canvas` (visual board). Files live inside a
**workspace** (the tenant that owns the tree); a workspace can have members and
pending invitations, so the model is multi-tenant even though the product is
used solo.

## Stack

- **Monorepo:** pnpm workspaces + Turborepo.
- **Backend:** NestJS + Prisma 7 (pg adapter) + Postgres. REST API, JWT auth.
  S3-compatible object storage (MinIO locally) for avatars and canvas assets.
  A `socket.io` gateway (`RealtimeModule`) broadcasts workspace mutation
  events and file presence over WebSocket, authenticated with the same JWT.
- **Frontend:** Vite + React 19 + React Router (SPA), TanStack Query (server
  state), Zustand (UI state), Tailwind v4. A `socket.io-client` connection
  (`features/realtime`) bridges those WebSocket events into the Query cache.
- **Shared:** `@mellon/shared` holds the TS types that API contracts (backend
  DTOs and frontend transport) both implement.

## Repository layout

```
mellon/
├── apps/
│   ├── backend/      # NestJS REST API (Prisma + Postgres)
│   └── frontend/     # Vite + React SPA
├── packages/
│   └── shared/       # cross-boundary TS types (one source of truth)
└── docs/             # architecture + roadmap
```

## Where to find more

- [docs/architecture.md](docs/architecture.md) — stack rationale, key decisions
  and trade-offs, data flow, backend module boundaries, frontend structure.
- [docs/roadmap.md](docs/roadmap.md) — delivery slices and current build status.
- **Data model** — the Prisma schema is the source of truth:
  [apps/backend/prisma/schema.prisma](apps/backend/prisma/schema.prisma).
- **Code conventions** — read before adding code:
  [apps/backend/CONVENTIONS.md](apps/backend/CONVENTIONS.md) (backend modules),
  [apps/frontend/CONVENTIONS.md](apps/frontend/CONVENTIONS.md) (frontend
  features).
- **Running the project** — the `README.md` at the repo root and inside each app
  cover setup and run commands only.
