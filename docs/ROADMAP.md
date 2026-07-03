# Mellon — Roadmap

Incremental slices, each independently shippable. Foundation → working v1.

**Status legend:** `[x]` done · `[~]` in progress · `[ ]` not started. See
[../apps/backend/CONVENTIONS.md](../apps/backend/CONVENTIONS.md) (backend modules)
and [../apps/frontend/CONVENTIONS.md](../apps/frontend/CONVENTIONS.md) (frontend
features) for the patterns all slices follow.

## Slice 23 — Full-text document search `[ ]` not started

- **Backend:** Postgres full-text search (`tsvector` + GIN index) over `.md`,
  `.txt`, and `NOTE` file content, workspace-scoped. New search endpoint returning
  ranked matches with file id/name/type and a snippet; NOTE JSON flattened to plain
  text for indexing. No new infra — reuse the existing Postgres.
- **Frontend UI:** the ⌘K palette today mixes actions (new file, settings, theme)
  and file-name matches from the loaded tree. Separate concerns: keep actions +
  quick navigation as one group, add a distinct "In documents" group backed by the
  search endpoint (debounced, content snippets with the match highlighted). Decide
  same bar vs. dedicated search surface during the slice — lean toward the same bar
  with grouped/sectioned results.
- _Exit:_ users can find a phrase inside their docs and jump to the file; actions
  and content matches are visually separated in the palette.

## Slice 24 — Public vs. internal roadmap split `[ ]` not started

- **Problem:** Settings › Roadmap renders this same `docs/ROADMAP.md` verbatim
  (`RoadmapSection.tsx` imports `@docs/ROADMAP.md?raw`), exposing internal detail —
  security-slice specifics, stack rationale, module boundaries — to end users.
- **Split:** keep `docs/ROADMAP.md` as the internal planning source; add a separate
  public roadmap (features and upcoming ideas only, no sensitive system/architecture
  detail) and point `RoadmapSection` at that file instead.
- _Exit:_ users see a curated feature-facing roadmap; internal planning stays
  private and out of the shipped bundle.

## Slice 25 — Security review + bug fixes `[ ]` not started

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
- [x] **Slice 20 — Block doc editor:** new `NOTE` file type — BlockNote WYSIWYG editor
      (slash menu, toolbar, drag handles), typed JSON content, autosave + realtime revision sync.
- [x] **Slice 21 — Resizable sidebar:** drag-to-resize + persisted width/collapsed state;
      workspace rail mode, settings icon-only nav, footer popovers/tooltips, ⌘B/Ctrl+B toggle.
- [x] **Slice 22 — Caching spike:** deferred Redis/queue infra for MVP (realtime already handles
      invalidation); tuned TanStack `staleTime`/`gcTime` on tree (Infinity) + file queries.
