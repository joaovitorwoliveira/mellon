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
- **Slice 5 — Frontend shell:** routing, layout, auth screens, REST client,
  TanStack Query, Zustand; frontend feature pattern established.
- **Slice 6 — Workspaces & membership:** multi-tenant workspaces, `X-Workspace-Id`,
  invites/onboarding, idempotent dev seed.
- **Slice 7 — Tree UI:** API-backed tree; create/rename/delete; `.md`/`.txt`/
  `.canvas` types with inline validation.
- **Slice 8 — Text & Markdown editors:** autosave `.txt`/`.md` editors; markdown
  source / split / preview (`react-markdown` + `remark-gfm`).
- **Slice 9 — Canvas editor:** Excalidraw (lazy-loaded) with debounced autosave
  (`{ elements, appState, files }`).
- **Slice 10 — Settings & shell polish:** settings save bars, command palette
  (⌘K), global shortcuts, canvas theme sync, `PATCH /auth/me`.
- **Slice 11 — Frontend polish:** skeletons, query retry banners, minimal toasts,
  save status in editors, focus traps, arrow-key tree nav, sidebar DnD, tooltips,
  editor file menu (rename/delete).
- **Slice 12 — Text & Markdown refinement:** markdown preview component overrides
  (`react-markdown` + `remark-gfm`); Shiki syntax highlighting (`react-shiki`) with
  theme sync; preview typography tied to editor font-size pref; extended `.md-preview`
  styles (lists, task lists, tables, images, code blocks); lazy-loaded preview chunk;
  dev seed `MoCs/moc.md` style reference.

## Slice 13 — Object storage `[ ]` not started

- Replace inline base64 blobs (profile avatars, future attachments) with object
  storage — MinIO or any S3-compatible bucket.
- Upload API, stored object keys/URLs on `User.avatarUrl` (and later file assets).
- _Exit:_ images no longer live in Postgres JSON/text columns.

## Slice 14 — Real-time collaboration (spike) `[ ]` not started

- Spike multi-user editing in the same workspace: two or more members changing
  `.txt`, `.md`, or canvas content at once without silent overwrites or data loss.
- Compare approaches — WebSockets/SSE presence, CRDT (e.g. Yjs), operational
  transform, optimistic locking, last-write-wins — per file type (text vs canvas).
- Map required backend, protocol, and frontend changes; Excalidraw may need a
  different strategy than plain text/markdown.
- _Exit:_ written proposal with recommended protocol, conflict model, and phased
  implementation path (or explicit defer).

## Slice 15 — Import & export (spike) `[ ]` not started

- Spike drag-and-drop import: drop `.txt` / `.md` from the desktop onto the tree
  (or editor) → create the file in the workspace with correct type and content,
  open in the right editor.
- Spike export path: download workspace files in a sensible format (single file,
  folder zip, etc.).
- **Canvas:** decide explicitly — likely out of scope for desktop drop (Excalidraw
  JSON is not a normal file extension); document alternatives if ever supported.
- _Exit:_ written proposal for import/export UX, API needs, and canvas boundaries;
  enough clarity to implement or defer.

## Slice 16 — TanStack hotkeys & router `[ ]` not started

- Spike **TanStack Hotkeys** (`@tanstack/react-hotkeys`) for keyboard shortcuts —
  scoped bindings, cross-platform `Mod`, sequences; compare with the current
  hand-rolled shortcut system.
- Spike **TanStack Router** as a possible replacement for React Router (typed
  routes, loaders, search params).
- _Exit:_ adopt or reject each library with a documented migration path if yes.

## Slice 17 — Auth & account `[ ]` not started

- **OAuth:** sign in with Google and GitHub (alpha), alongside existing email +
  password register/login.
- **Account:** email change flow, profile image upload via object storage (depends
  on Slice 13 or a minimal upload path), display name and plan visibility in
  settings.
- **Session UX:** clear login/register/forgot-password screens; link OAuth
  accounts to existing users where applicable.
- _Exit:_ users can authenticate with a provider or credentials; profile and
  email management match what settings already promises.
- Rethink the workspace select by the user (where the user can select the workspaces of he is part of and where he can change it)
- Maybe add some "GUEST" role to a workspace for a user to see the files but not able to edit anything

## Slice 18 — Security review `[ ]` not started

- Frontend: token/session handling during requests; nothing sensitive leaking via
  network errors, storage, or client state.
- Backend: auth boundaries, input validation, Prisma parameterization (SQL
  injection), secrets and config hygiene.
- _Exit:_ documented findings and fixes for critical/high issues before wider
  release.
