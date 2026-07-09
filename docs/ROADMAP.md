# Mellon — Roadmap

Incremental slices, each independently shippable. Foundation → working v1.

**Status legend:** `[x]` done · `[~]` in progress · `[ ]` not started. See
[../apps/backend/CONVENTIONS.md](../apps/backend/CONVENTIONS.md) (backend modules)
and [../apps/frontend/CONVENTIONS.md](../apps/frontend/CONVENTIONS.md) (frontend
features) for the patterns all slices follow.

Slices 31–35 come out of the 2026-07 product session. Thesis: devs now produce
more specs/docs than code (specs feed AI agents) — Mellon should be where a
team's specs live, readable by humans and agents, connected to the code.
Version history was considered and explicitly deferred.

## Slice 30 — Plan foundation (free vs. paid infra) `[~]` in progress

Full implementation plan: [plans/slice-30-plan-foundation.md](plans/slice-30-plan-foundation.md).

- [x] **Entitlements config:** `plan → entitlements` map in `@mellon/shared`
  (replaces `MAX_OWNED_WORKSPACES`); `User.plan` already in schema. Day 1:
  owned workspaces 3/10, members per workspace 5/20, files per workspace
  500/5000 (FREE/PAID).
- [x] **Backend enforcement:** limit checks in the create/invite/duplicate
  use-cases; workspace-scoped limits use the OWNER's plan; typed 403 body
  (`code: PLAN_LIMIT_REACHED`) so clients can react.
- [x] **Frontend gating:** `useEntitlements` hook + `WorkspaceDto.entitlements`;
  every backend-blocked action is disabled in the UI with the limit message;
  Upgrade button and limit states open a paid-interest feedback dialog
  (demand capture — no checkout exists).
- _Cut:_ payments (provider, checkout, subscription state) — deferred to a
  future slice, when there is something to sell.
- _Exit:_ limits enforced end-to-end for FREE and PAID (seeded) users; blocked
  UI captures paid-plan interest via the existing feedback flow. Production
  plan flip: `UPDATE "User" SET plan = 'PAID' WHERE email = '<email>';`

## Slice 31 — System-design canvas library `[ ]` not started

- [ ] **Shape library:** curated Mellon set of system-design components —
  database, cache, queue, load balancer, user/actor, service, external/cloud
  service. Each item is a grouped set of plain Excalidraw elements (shape +
  editable label), so the Slice 29 live session, `mergeCanvasElements`,
  persistence, and asset flow work unchanged; no new file type, no
  `CanvasContent` change.
- [ ] **Insertion UI:** the native library sidebar is hidden on purpose
  (`canvas-excalidraw.css`). Either re-enable it seeded through Excalidraw's
  `libraryItems` initial data, or build a Mellon-styled panel that inserts
  items programmatically — decide against [DESIGN.md](DESIGN.md); the panel
  must follow theme tokens.
- [ ] **Visual consistency:** shapes read correctly in dark and light themes
  (stroke/background from tokens, no baked-in hex).
- [ ] **Starter example:** consider an architecture example canvas in the
  starter kit (`workspaces/core/starter-kit`) showcasing the components.
- _Out of scope (future):_ bound/snap connectors; diagram-as-code (Mermaid/D2
  source — synergizes with Slice 33). Reference product: Eraser.io.
- _Exit:_ open a `.canvas`, insert pre-built system components from a Mellon
  panel, and collaborate on them live like any other elements.

## Slice 32 — Dev doc templates `[ ]` not started

- [ ] **Template set:** ADR, RFC, design doc, postmortem — opinionated
  skeletons with section headings and fill-in prompts, written for the dev
  audience.
- [ ] **Content home:** templates live next to the starter-kit template
  (shared, backend-consumable — `workspaces/core/starter-kit` is the
  precedent) so file creation can seed content server-side; decide md vs.
  `.note` (or both) per template.
- [ ] **Entry points:** "start from template" in the new-file flow — tree
  context menu and command palette; picking a template creates the file
  pre-filled via the existing create + content endpoints.
- [ ] **Scope guard:** static curated set only; user-defined custom templates
  stay out (future / paid-tier candidate for Slice 30 design).
- _Exit:_ creating a file offers template selection; choosing ADR yields a
  pre-filled ADR document.

## Slice 33 — MCP server `[ ]` not started

- [ ] **Goal:** agents (Claude Code, Cursor) read, search, and write workspace
  docs via Model Context Protocol — Mellon becomes the agent's context
  source, closing the "devs write specs for agents" thesis.
- [ ] **API keys:** per-user personal access tokens — generate/revoke in
  Settings, hashed at rest, workspace-scoped; MCP requests map to the user
  and pass the existing workspace + role guards (GUEST stays read-only).
- [ ] **Tools (thin adapter, no new business logic):** list tree, read file
  content, full-text search (reuse the `GET /files/search` service), and
  create/update md, txt, and note content via existing `FilesModule`
  use-cases.
- [ ] **Transport decision:** remote MCP endpoint on the NestJS backend
  (Streamable HTTP) vs. a published stdio proxy package — decide in-slice;
  remote avoids client install friction.
- [ ] **Realtime:** MCP writes emit the same workspace mutation events so open
  UIs update live.
- _Exit:_ generate a key in Settings, connect Claude Code, and have the agent
  read, search, and write workspace docs.

## Slice 34 — Wiki-links & backlinks `[ ]` not started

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

## Slice 35 — GitHub repo docs integration (spike) `[ ]` not started

- [ ] **Goal:** link a workspace folder to a repo path (e.g. `/docs`) so team
  docs live with the code. Reference model: GitBook Git Sync.
- [ ] **Access spike:** current GitHub OAuth only authenticates login — repo
  content needs a GitHub App (installation permissions, repo selection);
  scope minimal permissions and the install flow.
- [ ] **Sync model spike:** v1 one-way import (repo → Mellon) reusing the
  Slice 16 import pipeline, refreshed manually or via webhook; v2 writeback
  as branch + PR to avoid bidirectional merge complexity. Define the conflict
  story when a synced file is edited in Mellon.
- [ ] **Mapping questions:** md/txt map 1:1; decide whether `.note`/`.canvas`
  are excluded or exported as md; path mapping, multi-repo, API rate limits.
- _Exit (spike):_ documented decision on App permissions, sync model, and a
  scoped v1 plan.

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
