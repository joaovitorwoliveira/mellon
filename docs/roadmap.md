# Mellon — Roadmap

Incremental slices, each independently shippable. Foundation → working v1.

**Status legend:** `[x]` done · `[~]` in progress · `[ ]` not started. See
[../apps/backend/CONVENTIONS.md](../apps/backend/CONVENTIONS.md) (backend modules)
and [../apps/frontend/CONVENTIONS.md](../apps/frontend/CONVENTIONS.md) (frontend
features) for the patterns all slices follow.

## Completed `[x]`

- **Slice 0 — Foundation:** pnpm + Turborepo monorepo, NestJS/Vite/`packages/shared`
  scaffolds, specs in `/docs`.
- **Slice 1 — Backend data core:** Prisma schema (`User`, `Folder`, `File` +
  `FileType`), global `PrismaModule` (pg adapter), `GET /health`.
- **Slice 2 — Auth:** register/login (bcrypt 12), JWT strategy + guard,
  `GET /auth/me`. Established the backend module pattern (`auth` = reference).
- **Slice 3 — Folder API:** CRUD, move with cycle check, tree + breadcrumb
  (recursive CTE), owner-scoped, under `/folders/*`.
- **Slice 4 — File API:** CRUD, move, per-type content read/update, debounced
  autosave (`PATCH /files/:id/content`), under `/files/*`.
- **Slice 5 — Frontend shell:** routing, app layout, auth screens, REST client +
  TanStack Query, Zustand. Established the frontend feature pattern. _(Pending:
  live login verification against a running backend + DB.)_

## Slice 6 — Workspaces & membership `[ ] not started`

Reshape ownership so a **workspace** is the tenant that owns the tree. Each
workspace has an owner (its creator); others join as members via invitation. A
system-admin (dev superuser) exists seed-only; users carry a FREE/PAID tier
(unenforced for now). New users onboard by creating or joining a workspace; a
seed boots a ready workspace.

Detailed design + sub-slices live in **[workspaces.md](workspaces.md)** — delete
that doc once this slice ships and fold its final model into
[data-model.md](data-model.md).

- _Exit:_ register → create or join a workspace → see its shared tree; an owner
  invites a member who accepts via in-app notifications; the seed boots a
  workspace under a dev-admin with sample folders/files (creds printed).

## Slice 7 — Tree UI `[ ] not started`

- Render folder/file tree; create / rename / delete / move (drag); selection.
- _Exit:_ manage the tree fully from the UI.

## Slice 8 — Editors `[ ] not started`

- `.txt` plain editor. _(adds no major deps)_
- `.md` TipTap editor + autosave. _(adds `@tiptap/*`)_
- `canvas` Excalidraw editor + autosave. _(adds `@excalidraw/excalidraw`)_
- _Exit:_ edit and persist all three types.

> Editor libraries (TipTap, Excalidraw) are intentionally installed here, not in
> Slice 0, to keep the foundation lean.

## Slice 9 — Cross-reference `[ ] not started`

- Insert a canvas-file link inside a `.md`; resolve + navigate on click.
- _Exit:_ md references a canvas file, click opens it.

## Slice 10 — Polish `[ ] not started`

- Dark-first theme tokens, empty states, keyboard nav, error/loading states.

## Slice 11 — Hardening `[ ] not started`

- Validation coverage, consistent error handling, tests, deploy config (CI,
  Docker/Postgres, env management).
