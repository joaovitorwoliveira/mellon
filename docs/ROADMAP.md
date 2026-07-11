# Mellon — Roadmap

Incremental slices, each independently shippable. Foundation → working v1.

**Status legend:** `[x]` done · `[~]` in progress · `[ ]` not started. See
[../apps/backend/CONVENTIONS.md](../apps/backend/CONVENTIONS.md) (backend modules)
and [../apps/frontend/CONVENTIONS.md](../apps/frontend/CONVENTIONS.md) (frontend
features) for the patterns all slices follow.

## Slice 34 — GitHub docs sync `[~]` in progress

Plan: [specs/github-docs-sync.md](specs/github-docs-sync.md).

- [ ] **Goal:** Repo Connection + Synced Folder so repo md/txt stay fresh in the
      workspace beside Native Files (`.note` / `.canvas`); no stale manual copy.
- [ ] **Phase A — Inbound mirror:** GitHub App (not login OAuth); Repo Connection;
      bind folder ↔ repo path; import md/txt; manual + webhook refresh; Synced
      badges; Synced Files read-only; realtime mutations on inbound.
- [ ] **Phase B — Edit + Divergence:** editable Synced Files; inbound never
      overwrites Divergence (Pull / Keep); delete → pending-deletion Divergence.
- [ ] **Phase C — Writeback:** open PR for one file or a Divergence batch
      (edits / adds / deletes); clear Divergence after merge webhook.
- [ ] **Rules:** Native may live under Synced Folder (ignored by sync); new md/txt
      in Synced Folder are Synced + Divergence; unlink → Synced become Native;
      OWNER manages connection/binding; MEMBER edits + Writeback; GUEST reads.
- _Exit (full):_ bind `/docs`, stay fresh on push, edit with Divergence, open
  batch PR, merge, tree clean again. Ship phases A→B→C independently.

## Slice 35 — Wiki-links & backlinks `[ ]` not started

- [ ] **Link syntax:** typing `[[` in md and `.note` opens a file
      autocomplete; the result renders as a clickable link that opens the target
      file.
- [ ] **Stable references:** store links by file id (with display text), not
      by name, so links survive rename/move; decide the md serialization (e.g. a
      `mellon://file/<id>` link target) and the `.note` inline-content shape.
- [ ] **Backlinks index:** extract references server-side on content save into
      a link table (new Prisma model) so "referenced by" is a query, not a scan;
      surface backlinks in the editor UI.
- [ ] **Lifecycle states:** broken-link rendering when the target is deleted;
      display-text behavior on rename.
- [ ] **Cross-type links:** linking to `.canvas` files covers the md → canvas
      cross-link noted as future polish in [CANVAS.md](CANVAS.md).
- _Exit:_ type `[[` to link another file, open the target from the link, and
  see its backlinks; links survive rename.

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
- [x] **Slice 23 — Full-text document search:** Postgres `tsvector`/GIN over md/txt/NOTE content,
      `GET /files/search`; ⌘K palette gained a debounced "In documents" group with highlighted snippets.
- [x] **Slice 24 — Public vs. internal roadmap split:** `docs/PUBLIC_ROADMAP.md` for Settings ›
      Roadmap; `docs/ROADMAP.md` stays internal-only planning.
- [x] **Slice 25 — Security review + bug fixes:** fixed avatar-key IDOR (`PATCH /auth/me` null-only),
      login/register throttle, 1d JWT, WS event rate limit.
- [x] **Slice 26 — Publication prep & deploy:** starter kit + onboarding UX fixes, third-party
      licenses (`THIRD-PARTY-NOTICES.txt`), production deploy on Railway + Cloudflare R2.
- [x] **Slice 27 — Infrastructure & performance:** tree mutations cut to 1 RTT (direct cache
      patches), `GET /files` omits content, parallel guard, single-flight autosave. Findings in [INFRA.md](INFRA.md).
- [x] **Slice 28 — Workspace creation & email styling:** 3 owned workspaces max; branded Brevo
      templates in `@mellon/shared` + design-system preview; tree Duplicate + sibling name 409.
- [x] **Slice 29 — Canvas live co-edit + text collab polish:** server-authoritative
      `socket.io` canvas sessions with element merging, cursors, and durable flushes; text presence and conflict UX refined.
- [x] **Slice 30 — Plan foundation:** FREE/PAID entitlements in `@mellon/shared`, backend
      limit checks (403 `PLAN_LIMIT_REACHED`), UI gating + paid-interest capture.
- [x] **Slice 31 — System-design canvas library:** Mellon panel with 7 curated components,
      viewport-center insert + live session; architecture starter canvas.
- [x] **Slice 32 — Dev doc templates:** ADR, RFC, design doc, postmortem markdown skeletons;
      palette / tree / home entry points; starter kit trimmed to Welcome + Board + note.
- [x] **Slice 33 — Internationalization (en + pt-BR):** hand-rolled seam (typed TS catalog + `t()` +
      `Intl`); locale in `mellon-prefs` (localStorage) threads via `Accept-Language` to localized Brevo emails.
