# Mellon — Roadmap

Incremental slices, each independently shippable. Foundation → working v1. No
feature code until Slice 1.

**Status legend:** `[x]` done · `[~]` in progress · `[ ]` not started.
Per-slice status sits next to the heading so agents can scan it. See
[../apps/backend/CONVENTIONS.md](../apps/backend/CONVENTIONS.md) for the backend
module pattern all new slices follow.

## Slice 0 — Foundation `[x] done`

- Monorepo: pnpm workspaces + Turborepo.
- Scaffolds: NestJS backend, Vite React frontend, `packages/shared`.
- Specs in `/docs`. Initial commit.
- _Exit:_ `pnpm install` clean, both apps boot, docs in place. ✅

## Slice 1 — Backend data core `[x] done`

- Prisma schema: `User`, `Folder`, `File` + `FileType` enum (see
  [data-model.md](data-model.md)). First migration (`init`).
- `PrismaModule` (global, Prisma 7 pg driver adapter), health endpoint.
- _Exit:_ migrate + generate clean, `GET /health` green. ✅
- _Notes:_ no global `/api` prefix yet (kept default `GET /` scaffold + e2e
  intact); health lives at `/health`.

## Slice 2 — Auth `[x] done`

- Register / login, bcrypt (12 rounds), JWT strategy + guard, current-user.
- Shared auth DTO types in `packages/shared` (`RegisterRequest`,
  `LoginRequest`, `AuthResponse`, `AuthUser`).
- _Exit:_ protected route rejects without token, returns current user with one. ✅
- _Notes:_ established the backend module pattern (see
  [CONVENTIONS.md](../apps/backend/CONVENTIONS.md)) — `auth` is the reference
  module. Routes under `/auth/*` (current-user at `GET /auth/me`, not `/me`).
  `User` table owned by `AuthRepository` for now; a dedicated `UsersModule` is
  deferred until profile features need it. Global `ValidationPipe` wired in
  `main.ts`.

## Slice 3 — Folder API `[x] done`

- CRUD; move with cycle check; tree read (recursive CTE); breadcrumb.
- Owner-scoped on every query.
- _Exit:_ build a nested tree and fetch a subtree via API. ✅
- _Notes:_ routes under `/folders/*`, all `JwtAuthGuard`-protected. Subtree +
  breadcrumb via raw recursive CTE in `FoldersRepository` (only Prisma file).
  Cycle check on move rejects moving into self or a descendant (400). Delete
  cascades children/files via schema FKs. `FoldersService` exported for reuse.

## Slice 4 — File API `[x] done`

- CRUD; move; per-type content read/update; debounced autosave endpoint.
- _Exit:_ create one file of each type, persist + reload content. ✅
- _Notes:_ routes under `/files/*`, `JwtAuthGuard`-protected. Content is one
  JSONB column; new files seed empty per-type content; `PATCH /files/:id/content`
  backs autosave. Folder-existence checks reuse `FoldersService.getFolder`
  (FilesModule imports FoldersModule) so the File module never touches the
  Folder table. List supports `?folderId=` filter. Module tests now live in a
  `tests/` folder per module (see CONVENTIONS.md); `auth` was migrated too.

## Slice 5 — Frontend shell `[ ] not started`

- Routing, app layout (sidebar + main pane), auth screens.
- REST client + TanStack Query setup; Zustand store skeleton.
- _Exit:_ log in, see empty workspace shell.

## Slice 6 — Tree UI `[ ] not started`

- Render folder/file tree; create / rename / delete / move (drag); selection.
- _Exit:_ manage the tree fully from the UI.

## Slice 7 — Editors `[ ] not started`

- `.txt` plain editor. _(adds no major deps)_
- `.md` TipTap editor + autosave. _(adds `@tiptap/*`)_
- `canvas` Excalidraw editor + autosave. _(adds `@excalidraw/excalidraw`)_
- _Exit:_ edit and persist all three types.

## Slice 8 — Cross-reference `[ ] not started`

- Insert a canvas-file link inside a `.md`; resolve + navigate on click.
- _Exit:_ md references a canvas file, click opens it.

## Slice 9 — Polish `[ ] not started`

- Dark-first theme tokens, empty states, keyboard nav, error/loading states.

## Slice 10 — Hardening `[ ] not started`

- Validation coverage, consistent error handling, tests, deploy config (CI,
  Docker/Postgres, env management).

> Editor libraries (TipTap, Excalidraw) are intentionally **not installed in
> Slice 0** — they land in Slice 7 to keep the foundation lean.
