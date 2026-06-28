# Mellon

A minimalist, dark-first personal knowledge workspace for developers. Infinite
folder nesting, three independent file types (`.md`, `.txt`, `canvas`).
Single-player in v1.

> Status: **Slice 0 — Foundation.** Stack and structure are set; feature code
> starts at Slice 1. See [docs/roadmap.md](docs/roadmap.md).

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
- pnpm `9.x`
- Postgres (local or container)

## Getting started

```bash
pnpm install

# backend env
cp apps/backend/.env.example apps/backend/.env   # then set DATABASE_URL, JWT_SECRET

pnpm dev          # runs all apps via turbo
```

## Docs

- [overview.md](docs/overview.md) — vision, scope, out of scope
- [architecture.md](docs/architecture.md) — stack, decisions, data flow
- [data-model.md](docs/data-model.md) — entities, tree, content persistence
- [roadmap.md](docs/roadmap.md) — delivery slices
