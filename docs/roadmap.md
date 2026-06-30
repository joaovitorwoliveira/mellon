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
- **Slice 6 — Workspaces & membership:** workspace as tenant (`workspaceId` on
  tree rows); `X-Workspace-Id` + `WorkspaceMemberGuard`; create/list/switch
  workspaces; invite/accept/decline via in-app notifications; two-step onboarding;
  idempotent seed with dev admin + sample tree.
- **Slice 7 — Tree UI:** folder/file tree from the API; selection; create/rename/
  delete; extension-based file types (`.md`, `.txt`, `.canvas`) with inline
  validation; expand-on-create and auto-rename flow. _(Drag/move → later polish.)_
- **Slice 8 — Text & Markdown editors:** `.txt` and `.md` editors with line
  numbers, debounced autosave, and three markdown view modes (source / split /
  preview). Markdown stored as raw string (`{ markdown }`); preview via
  `react-markdown` + `remark-gfm`. Frontend split into `files`, `tree`, and
  `shell` features.
- **Slice 9 — Canvas editor:** Excalidraw editor (lazy-loaded) with debounced
  autosave; persists `{ elements, appState, files }` via existing
  `PATCH /files/:id/content`. _(adds `@excalidraw/excalidraw`)_

## Slice 10 — FIX (cmd + k shortcut modal) + make configs work `[x]` done

- make all configs work,
- logout button
- put mellon logo on the locals where has a purble square
- edit profile options on settings (image, name, email ...)
- settings button shortcut somewhere..

## Slice 11 — Polish `[ ]` not started

- Dark-first theme tokens, empty states, keyboard nav, error/loading states.

## Slice 12 — Text & Markdown refinement `[ ]` not started

- Editor UX polish: syntax highlighting, scroll-synced gutter, keyboard shortcuts.
- Evaluate alternative renderers or editors (CodeMirror, TipTap, marked, etc.).
- Preview styling, export, and performance for large documents.
- _Exit:_ deliberate improvements to `.txt` / `.md` editing after v1 ships.
- user should be able to move files on the sidebar.

## Slice 13 — Object storage `[ ]` not started

- Replace inline base64 blobs (profile avatars, future attachments) with object
  storage — MinIO or any S3-compatible bucket.
- Upload API, stored object keys/URLs on `User.avatarUrl` (and later file assets).
- _Exit:_ images no longer live in Postgres JSON/text columns.
