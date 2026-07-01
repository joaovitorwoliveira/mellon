# Mellon — Roadmap

Incremental slices, each independently shippable. Foundation → working v1.

**Status legend:** `[x]` done · `[~]` in progress · `[ ]` not started. See
[../apps/backend/CONVENTIONS.md](../apps/backend/CONVENTIONS.md) (backend modules)
and [../apps/frontend/CONVENTIONS.md](../apps/frontend/CONVENTIONS.md) (frontend
features) for the patterns all slices follow.

## Slice 15 — Frontend design system & component library `[~]` not started

- **Component standardization:** replace ad-hoc UI primitives across the app with
  project-owned components — buttons, inputs, selects, checkboxes, toggles, text
  areas, labels, badges, tooltips, and any other shared building blocks — each
  following a single design language (tokens, spacing, typography, states).
- **Design spec:** document variants, sizes, disabled/loading/error states, and
  usage rules so new features reach for the library instead of one-off markup.
- **Loading & skeleton audit:** audit every screen and editor (tree, settings,
  `.txt`/`.md`/canvas, etc.) and replace stray loading text or spinners with
  consistent skeleton placeholders — canvas currently shows a plain "loading"
  message where a skeleton is expected.
- **Admin-only Design System tab:** add a new section in Settings, visible only to
  admins, that renders a live visual catalog of every component and variant — a
  single place to review changes and catch regressions before they spread.
- _Exit:_ core primitives extracted and documented; loading states consistent
  app-wide; admin catalog in Settings shows the full component set; remaining
  screens can migrate incrementally.

## Slice 16 — Import & export (spike) `[ ]` not started

- Spike drag-and-drop import: drop `.txt` / `.md` from the desktop onto the tree
  (or editor) → create the file in the workspace with correct type and content,
  open in the right editor.
- Spike export path: download workspace files in a sensible format (single file,
  folder zip, etc.).
- **Canvas:** decide explicitly — likely out of scope for desktop drop (Excalidraw
  JSON is not a normal file extension); document alternatives if ever supported.
- _Exit:_ written proposal for import/export UX, API needs, and canvas boundaries;
  enough clarity to implement or defer.
- Check some lib to implement flowchartview on .md preview

## Slice 17 — TanStack hotkeys & router `[ ]` not started

- Spike **TanStack Hotkeys** (`@tanstack/react-hotkeys`) for keyboard shortcuts —
  scoped bindings, cross-platform `Mod`, sequences; compare with the current
  hand-rolled shortcut system.
- Spike **TanStack Router** as a possible replacement for React Router (typed
  routes, loaders, search params).
- _Exit:_ adopt or reject each library with a documented migration path if yes.

## Slice 18 — Auth & account `[ ]` not started

- **OAuth:** sign in with Google and GitHub (alpha), alongside existing email +
  password register/login.
- **Account:** email change flow, display name and plan visibility in settings
  (profile image upload shipped in Slice 13).
- **Session UX:** clear login/register/forgot-password screens; link OAuth
  accounts to existing users where applicable.
- _Exit:_ users can authenticate with a provider or credentials; profile and
  email management match what settings already promises.
- Rethink the workspace select by the user (where the user can select the workspaces of he is part of and where he can change it)
- Maybe add some "GUEST" role to a workspace for a user to see the files but not able to edit anything

## Slice 19 — Security review `[ ]` not started

- Frontend: token/session handling during requests; nothing sensitive leaking via
  network errors, storage, or client state.
- Backend: auth boundaries, input validation, Prisma parameterization (SQL
  injection), secrets and config hygiene.
- _Exit:_ documented findings and fixes for critical/high issues before wider
  release.

## Last slice — Publication prep `[ ]` not started

- **Third-party licenses:** add an "open source licenses" / acknowledgements
  section (About / Settings) listing bundled OSS deps (Excalidraw and others,
  all MIT/Apache-2.0/BSD — checked with `license-checker`) with their
  copyright notice, satisfying MIT's notice-inclusion requirement.
- _Exit:_ app ready to publish; this slice absorbs any other pre-launch items
  as they come up.

---

## Completed

- [x] **Slice 0 — Foundation:** pnpm + Turborepo monorepo, NestJS/Vite/`packages/shared`
      scaffolds, specs in `/docs`.
- [x] **Slice 1 — Backend data core:** Prisma schema (`User`, `Folder`, `File` +
      `FileType`), global `PrismaModule` (pg adapter), `GET /health`.
- [x] **Slice 2 — Auth:** register/login (bcrypt 12), JWT strategy + guard,
      `GET /auth/me`. Established the backend module pattern (`auth` = reference).
- [x] **Slice 3 — Folder API:** CRUD, move with cycle check, tree + breadcrumb
      (recursive CTE), owner-scoped, under `/folders/*`.
- [x] **Slice 4 — File API:** CRUD, move, per-type content read/update, debounced
      autosave (`PATCH /files/:id/content`), under `/files/*`.
- [x] **Slice 5 — Frontend shell:** routing, layout, auth screens, REST client,
      TanStack Query, Zustand; frontend feature pattern established.
- [x] **Slice 6 — Workspaces & membership:** multi-tenant workspaces, `X-Workspace-Id`,
      invites/onboarding, idempotent dev seed.
- [x] **Slice 7 — Tree UI:** API-backed tree; create/rename/delete; `.md`/`.txt`/
      `.canvas` types with inline validation.
- [x] **Slice 8 — Text & Markdown editors:** autosave `.txt`/`.md` editors; markdown
      source / split / preview (`react-markdown` + `remark-gfm`).
- [x] **Slice 9 — Canvas editor:** Excalidraw (lazy-loaded) with debounced autosave
      (`{ elements, appState, files }`).
- [x] **Slice 10 — Settings & shell polish:** settings save bars, command palette
      (⌘K), global shortcuts, canvas theme sync, `PATCH /auth/me`.
- [x] **Slice 11 — Frontend polish:** skeletons, query retry banners, minimal toasts,
      save status in editors, focus traps, arrow-key tree nav, sidebar DnD, tooltips,
      editor file menu (rename/delete).
- [x] **Slice 12 — Text & Markdown refinement:** Shiki highlighting, preview
      typography/styles, lazy preview chunk, dev seed style reference.
- [x] **Slice 13 — Object storage:** MinIO + presigned PUT/GET; avatar and canvas
      asset uploads; orphan cleanup; frontend hydration.
- [x] **Slice 14 — Real-time collaboration:** passive sync + optimistic locking via
      socket.io; remote apply when editor clean; `409` conflict banner; basic presence.
      Live co-editing deferred.
