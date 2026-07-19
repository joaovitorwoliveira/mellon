# Mellon — Agent Guide

Mellon is a planning workspace for software projects — docs and visual
canvases side by side — where users organize files in an infinitely
nestable folder tree. File types are `.md` (markdown), `.note` (BlockNote
WYSIWYG), and `.canvas` (visual board). Files live inside a **workspace** (the tenant
that owns the tree); a workspace has role-scoped members (`OWNER` / `MEMBER` /
`GUEST` — guests are read-only) and pending invitations, and members
collaborate in real time — file mutations and presence broadcast live
over WebSocket (`RealtimeModule`). Canvas files use a server-authoritative
live session; md / `.note` keep passive sync with optimistic locking
and conflict resolution. Documents link to each other by file id (`[[` picker,
`mellon://file/<id>`), with a `FileLink` index powering backlinks.

## Stack

- **Monorepo:** pnpm workspaces + Turborepo.
- **Backend:** NestJS + Prisma 7 (pg adapter) + Postgres. REST API, JWT auth
  (email/password and GitHub OAuth), Brevo transactional email for
  verification and password flows.
  S3-compatible object storage (MinIO locally) for avatars, canvas, and note assets.
  `FeedbackModule` relays in-app product feedback via Brevo email.
  A `socket.io` gateway (`RealtimeModule`) broadcasts workspace mutation
  events, file presence, and canvas live-session events over WebSocket,
  authenticated with the same JWT.
- **Frontend:** Vite + React 19 + React Router (SPA), TanStack Query (server
  state), Zustand (UI state), Tailwind v4. UI i18n: typed catalog in
  `common/i18n` (`en` + `pt-BR`). A `socket.io-client` connection
  (`features/realtime`) bridges those WebSocket events into the Query cache.
  The command palette debounces full-text file search (`GET /files/search`).
- **Shared:** `@mellon/shared` holds the TS types that API contracts (backend
  DTOs and frontend transport) both implement, plus transactional email
  templates and locale constants (`SUPPORTED_LOCALES`).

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

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — stack rationale, key decisions
  and trade-offs, data flow, backend module boundaries, frontend structure.
- [docs/PRODUCT.md](docs/PRODUCT.md) — product purpose, brand personality, design principles.
- [docs/CANVAS.md](docs/CANVAS.md) — Excalidraw canvas editor (data shape, live session, assets).
- [docs/ROADMAP.md](docs/ROADMAP.md) — delivery slices and current build status.
- [docs/DESIGN.md](docs/DESIGN.md) — UI design spec (component variants, usage rules).
- **Data model** — the Prisma schema is the source of truth:
  [apps/backend/prisma/schema.prisma](apps/backend/prisma/schema.prisma).
- **Code conventions** — read before adding code:
  [apps/backend/CONVENTIONS.md](apps/backend/CONVENTIONS.md) (backend modules),
  [apps/frontend/CONVENTIONS.md](apps/frontend/CONVENTIONS.md) (frontend
  features).
- **Running the project** — the `README.md` at the repo root and inside each app
  cover setup and run commands only.

## Agent skills

### Issue tracker

Issues live as GitHub issues in `joaovitorwoliveira/mellon`, driven by the `gh`
CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five canonical roles, each label string equal to its name. See
`docs/agents/triage-labels.md`.

### Domain docs

Single-context — one `CONTEXT.md` plus `docs/adr/` at the repo root. See
`docs/agents/domain.md`.

### AI assistant skill catalogue

The in-product assistant's skills (`brainstorm`, `grill`, `spec`) live as
versioned markdown in `packages/shared/src/skills/definitions/`, codegen'd
into `packages/shared/src/skills/generated/skill-catalogue.ts`. Upstream
attribution and licence for the adapted skill bodies are recorded in
`packages/shared/src/skills/definitions/ATTRIBUTION.md`.
