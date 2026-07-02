# Mellon — Roadmap

Incremental slices, each independently shippable. Foundation → working v1.

**Status legend:** `[x]` done · `[~]` in progress · `[ ]` not started. See
[../apps/backend/CONVENTIONS.md](../apps/backend/CONVENTIONS.md) (backend modules)
and [../apps/frontend/CONVENTIONS.md](../apps/frontend/CONVENTIONS.md) (frontend
features) for the patterns all slices follow.

## Slice 20 — Block doc editor `[ ]` not started

- **New file type:** a Notion-style doc — structured blocks (headings, paragraphs,
  to-dos, lists) edited in a single WYSIWYG surface instead of raw markdown source
  or a separate preview pane.
- **Keyboard-first authoring:** slash commands and shortcuts for block types
  (H1–H3, checklist, bullet/numbered list, quote, code, etc.); content stored as
  a typed JSON document in `File.content`, with export/import to `.md` considered
  later.
- **Research + spike first:** evaluate editor libs (e.g. Tiptap, BlockNote, Lexical,
  Plate) against Mellon constraints — autosave, realtime sync, theme tokens,
  bundle size — before locking schema and API.
- _Exit:_ users can create, edit, and reopen block docs in the tree alongside
  `.md`, `.txt`, and `.canvas`; autosave and workspace scoping match existing
  file types. _(Plan doc — `FileType` name, content schema, lib choice — before build.)_

## Slice 21 — Resizable sidebar `[ ]` not started

- **User-controlled width:** let users drag to resize the sidebar; persist the
  chosen width (or collapsed state) per context.
- **Settings sidebar:** collapsed mode is icon-only — nav labels hidden, icons
  remain usable.
- **Files sidebar:** define a minimized state for the file tree (exact behavior
  TBD — e.g. narrow rail vs fully collapsed); plan before build.
- _Exit:_ both sidebars support resize and a collapsed/minimized mode; persisted
  preference survives reload. _(Plan doc for files-sidebar minimized UX before build.)_

## Slice 22 — Caching spike `[ ]` not started

- **Worth it now?** Spike whether Mellon should add server- or client-side caching
  at this stage, or defer until traffic and hot paths are clearer.
- **If yes, where?** Compare candidates — TanStack Query tuning, API response
  cache (in-process vs Redis), tree/file read paths, presigned URL reuse, CDN for
  static assets — against realtime invalidation, workspace scoping, and ops cost
  (Supabase + hosting).
- _Exit:_ short plan doc with a clear recommendation (defer vs adopt now), scoped
  first targets if adopt, and explicit non-goals.

## Slice 23 — Security review + bug fixes `[ ]` not started

- Frontend: token/session handling during requests; nothing sensitive leaking via
  network errors, storage, or client state.
- Backend: auth boundaries, input validation, Prisma parameterization (SQL
  injection), secrets and config hygiene.
- _Exit:_ documented findings and fixes for critical/high issues before wider
  release.

## Last slice — Publication prep `[ ]` not started

- **Production database:** managed Postgres (e.g. Supabase) via deploy env vars; local Docker
  Postgres stays the dev default.
- **Third-party licenses:** add an "open source licenses" / acknowledgements
  section (About / Settings) listing bundled OSS deps (Excalidraw and others,
  all MIT/Apache-2.0/BSD — checked with `license-checker`) with their
  copyright notice, satisfying MIT's notice-inclusion requirement.
- _Exit:_ app ready to publish; this slice absorbs any other pre-launch items
  as they come up.

---

## Completed

Keep each entry to two lines (roughly 170 characters) — link to code, docs, or
commits for detail instead of growing the summary here.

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
- [x] **Slice 15 — Frontend design system:** token-based primitives extracted and
      documented (`DESIGN.md`), with an admin-only live catalog in Settings.
- [x] **Slice 16 — Import & export:** tree DnD import (md/txt/excalidraw, OS folders);
      single-file + folder ZIP export, Chromium drag-out, Mermaid preview.
- [x] **Slice 17 — TanStack hotkeys & router:** rejected both libs (Hotkeys is alpha;
      Router not worth it for 6 routes); built an in-house `useShortcut` hook + registry.
- [x] **Slice 18 — Auth & account:** GitHub OAuth + Brevo mail (email change, forgot/set
      password); workspace roles (`OWNER`/`MEMBER`/`GUEST`), role management, leave workspace.
- [x] **Slice 19 — Workspace starter kit & seed:** `myprojects/` starter tree on workspace
      create; shared template in `workspaces/core/starter-kit`; multi-user dev seed refresh.
