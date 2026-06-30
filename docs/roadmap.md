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
- **Slice 10 — Settings, shortcuts & shell polish:** functional settings (account,
  appearance, editor) with save bars and live preview; `PATCH /auth/me` for name
  and avatar; Mellon logo and user avatar across shell; command palette as the
  primary action surface (⌘K); global shortcuts (⌘,, ⌘S force-save, Esc); settings
  sidebar keyboard nav with Account as default; file rename selects stem only;
  canvas theme synced with app theme.

## Slice 11 — Frontend polish `[ ]` not started

Pass over the whole UI and make states explicit and consistent — the app should
feel finished even when things go wrong or take time.

- **Loading:** skeletons or placeholders where data is fetched (tree, file
  content, workspace list, settings profile); avoid layout shift and blank panes.
- **Errors:** user-facing messages for failed API calls (network, 4xx/5xx);
  retry where it makes sense; toasts or inline banners instead of silent failure.
- **Status & feedback:** save indicators (dirty / saving / saved) aligned across
  editors; disabled states during mutations; confirm destructive actions.
- **Empty states:** consistent copy and actions when there is no selection, no
  files, or no workspace members.
- **Accessibility & keyboard:** focus traps in modals, visible focus, arrow-key
  nav where lists/menus exist; shortcuts documented in settings.
- _Exit:_ every major surface has clear loading, error, and empty behavior; no
  dead ends after a failed request.

## Slice 12 — Text & Markdown refinement `[ ]` not started

- Editor UX polish: syntax highlighting, scroll-synced gutter, editor-specific
  shortcuts.
- Evaluate alternative renderers or editors (CodeMirror, TipTap, marked, etc.).
- Preview styling, export, and performance for large documents.
- Sidebar drag-and-drop to move files and folders in the tree.
- _Exit:_ deliberate improvements to `.txt` / `.md` editing and file tree
  interaction after v1 ships.

## Slice 13 — Object storage `[ ]` not started

- Replace inline base64 blobs (profile avatars, future attachments) with object
  storage — MinIO or any S3-compatible bucket.
- Upload API, stored object keys/URLs on `User.avatarUrl` (and later file assets).
- _Exit:_ images no longer live in Postgres JSON/text columns.

## Slice 14 — Auth & account `[ ]` not started

- **OAuth:** sign in with Google and GitHub (alpha), alongside existing email +
  password register/login.
- **Account:** email change flow, profile image upload via object storage (depends
  on Slice 13 or a minimal upload path), display name and plan visibility in
  settings.
- **Session UX:** clear login/register/forgot-password screens; link OAuth
  accounts to existing users where applicable.
- _Exit:_ users can authenticate with a provider or credentials; profile and
  email management match what settings already promises.
