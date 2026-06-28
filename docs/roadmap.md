# Mellon — Roadmap

Incremental slices, each independently shippable. Foundation → working v1. No
feature code until Slice 1.

## Slice 0 — Foundation (current)

- Monorepo: pnpm workspaces + Turborepo.
- Scaffolds: NestJS backend, Vite React frontend, `packages/shared`.
- Specs in `/docs`. Initial commit.
- _Exit:_ `pnpm install` clean, both apps boot, docs in place.

## Slice 1 — Backend data core

- Prisma schema: `User`, `Folder`, `File` + `FileType` enum (see
  [data-model.md](data-model.md)). First migration.
- `PrismaModule`, health endpoint.
- _Exit:_ migrate + generate clean, `GET /health` green.

## Slice 2 — Auth

- Register / login, bcrypt, JWT strategy + guard, `GET /me`.
- Shared auth DTO types in `packages/shared`.
- _Exit:_ protected route rejects without token, returns current user with one.

## Slice 3 — Folder API

- CRUD; move with cycle check; tree read (recursive CTE); breadcrumb.
- Owner-scoped on every query.
- _Exit:_ build a nested tree and fetch a subtree via API.

## Slice 4 — File API

- CRUD; move; per-type content read/update; debounced autosave endpoint.
- _Exit:_ create one file of each type, persist + reload content.

## Slice 5 — Frontend shell

- Routing, app layout (sidebar + main pane), auth screens.
- REST client + TanStack Query setup; Zustand store skeleton.
- _Exit:_ log in, see empty workspace shell.

## Slice 6 — Tree UI

- Render folder/file tree; create / rename / delete / move (drag); selection.
- _Exit:_ manage the tree fully from the UI.

## Slice 7 — Editors

- `.txt` plain editor. _(adds no major deps)_
- `.md` TipTap editor + autosave. _(adds `@tiptap/*`)_
- `canvas` Excalidraw editor + autosave. _(adds `@excalidraw/excalidraw`)_
- _Exit:_ edit and persist all three types.

## Slice 8 — Cross-reference

- Insert a canvas-file link inside a `.md`; resolve + navigate on click.
- _Exit:_ md references a canvas file, click opens it.

## Slice 9 — Polish

- Dark-first theme tokens, empty states, keyboard nav, error/loading states.

## Slice 10 — Hardening

- Validation coverage, consistent error handling, tests, deploy config (CI,
  Docker/Postgres, env management).

> Editor libraries (TipTap, Excalidraw) are intentionally **not installed in
> Slice 0** — they land in Slice 7 to keep the foundation lean.
