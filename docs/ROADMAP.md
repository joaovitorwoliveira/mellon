# Mellon — Roadmap

Incremental slices, each independently shippable. Foundation → working v1.

**Status legend:** `[x]` done · `[~]` in progress · `[ ]` not started. See
[../apps/backend/CONVENTIONS.md](../apps/backend/CONVENTIONS.md) (backend modules)
and [../apps/frontend/CONVENTIONS.md](../apps/frontend/CONVENTIONS.md) (frontend
features) for the patterns all slices follow.

## Slice 19 — Workspace starter kit & seed `[ ]` not started

- **Starter content on workspace create:** when a user creates a workspace, seed
  a small folder tree (e.g. `My project/`) with pre-filled files — not a frontend
  tutorial overlay, but onboarding written *inside* the docs: a `.md` intro, a
  `.txt` quick-capture example, and a `.canvas` board showing how canvases work.
- **Shared template module:** one source of truth for folder/file names and
  content, reused by `create-workspace` and the dev seed so local demo data and
  new-user workspaces stay aligned.
- **Dev seed refresh:** rework `prisma/seed.ts` around that template — realistic
  tree for contributors (multi-user, invites, varied file types) without
  duplicating inline content blobs.
- _Exit:_ new workspaces open with a non-empty tree; `pnpm db:seed` produces a
  coherent demo workspace; starter copy is easy to tweak in one place.
  _(Plan doc — folder naming, file copy, canvas payload — to refine before build.)_

## Slice 20 — Supabase database `[ ]` not started

- Move Postgres off local Docker to Supabase; keep Prisma 7 + pg adapter — only
  the connection target and env wiring change.
- Supabase **branching:** a **dev** branch for day-to-day work and a **prod**
  branch for the deployed app — easier to inspect data and run migrations than
  juggling a local container for a staging environment.
- Document `DATABASE_URL` (and any pooler URL) per environment; update
  `.env.example`, README, and local setup so new contributors can point at dev
  without Docker Postgres.
- _Exit:_ dev and prod branches provisioned, Prisma migrations applied on both,
  app runs end-to-end against Supabase dev; prod branch ready for deploy.
  _(Details — pooler vs direct, seed strategy, CI — to refine in a plan doc.)_

## Slice 21 — Security review + bug fixes `[ ]` not started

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
