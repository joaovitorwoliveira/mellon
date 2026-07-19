# Mellon — Roadmap

Incremental slices, each independently shippable. Foundation → working v1.

**Status legend:** `[x]` done · `[~]` in progress · `[ ]` not started. See
[../apps/backend/CONVENTIONS.md](../apps/backend/CONVENTIONS.md) (backend modules)
and [../apps/frontend/CONVENTIONS.md](../apps/frontend/CONVENTIONS.md) (frontend
features) for the patterns all slices follow.

## Slice 37 — Assistant kickoff flow `[ ]` not started

Full spec: [docs/issues/assistant-kickoff-flow/spec.md](issues/assistant-kickoff-flow/spec.md).

- [ ] **Staged conversation:** Brainstorm → Grill → Spec → Diagram, each a
      normal multi-turn conversation under its skill's system instructions (no
      free-form agent loop — no tool-calling context retrieval is introduced).
      Any stage can be entered directly; current stage visible via the
      existing Slice 36 skill picker highlight (no new indicator UI).
- [ ] **Stage skills:** Brainstorm / Grill / Spec already exist (Slice 36).
      Diagram is a new skill, built for Mellon: no market skill emits our
      Excalidraw-based data model (Slice 31 library + canvas content shape).
- [ ] **Stage boundaries:** stage advance happens only through an explicit UI
      action (Materialize / Guided handoff), never inferred from model text —
      observed in Slice 36, where Brainstorm announced the idea was ready to
      write down and then, on a bare "yes", slid straight into spec-level
      questions inside the same session.
- [ ] **Doc materialization:** any stage's conversation can be turned into a
      `.md` document via an explicit "write to document" action — one extra
      synthesis pass into prose, not a transcript dump. Spec stage keeps its
      existing 6-section skill structure (Problem/Solution/User stories/
      Decisions/Out of scope/Open questions) as the materialized doc, not a
      separate project-folder/template flow. Each new doc references the prior
      stage's doc via a Slice 35 `[[wikilink]]` rather than duplicating its
      content; files appear in the tree live.
- [ ] **Guided handoff:** after materializing, a one-click action opens the new
      doc and switches the assistant panel to the next stage's skill together.
- [ ] **Context sources:** a stage sees only chat history, the currently open
      file, and files the user explicitly `@mention`s (new composer picker,
      analogous to the existing `[[` wiki-link picker) — never an autonomous
      project-wide search or fetch.
- [ ] **Canvas generation:** Diagram stage emits a constrained intermediate
      representation (components + connections + layout hints); backend
      validates and converts to Excalidraw JSON — the model never emits raw
      Excalidraw. On validation failure, one bounded retry feeding the error
      back to the model, then a clear error to the user (no silent fallback,
      no partial canvas). Output lands as normal editable elements on a new
      canvas file, inserted via the same viewport-center-insert mechanism
      Slice 31's library already uses.
- [ ] **Diagram types:** system design (Slice 31's 12-component library) and
      user flow/journey — both in scope for this slice. User flow needs a new,
      comparably-sized set of flow-specific canvas components (steps, decision
      branches) that don't exist yet; accepted as in-scope work, not deferred.
- _Exit:_ describe an idea in the panel, walk the stages (or start mid-flow),
  and get an interlinked doc chain plus an architecture or user-flow canvas.

## Slice 38 — Assistant file-context chat `[ ]` not started

- [ ] **Open-file context:** the same panel converses about the currently open
      file — questions and text suggestions only, no write actions on existing
      files yet.
- _Later (unscheduled):_ write actions on existing files (feature docs, expand
  section, canvas from an existing doc), user-authored skills (paste text /
  connect external repos), multi-user sessions, BYOK.

## Slice 39 — Content confidentiality `[ ]` not started

Users store sensitive material in their workspaces; today the server reads all
file content in the clear. Goal: reduce (and eventually remove) our access to
document content. Explored as three levels — the choice is which level, not
whether to encrypt.

- [ ] **Level 1 — encryption at rest (this slice):** envelope encryption of
      `File` content with a per-workspace key held in a KMS; the app still
      decrypts in memory, so it protects against a database dump, a leaked
      backup, or direct Postgres access — not against us. Design the key model
      (key per workspace, crypto isolated behind one interface) so Level 2 is
      reachable without a rewrite. Search moves to a separate index or
      post-decrypt filtering.
- _Level 2 — full E2EE (unscheduled, months of work):_ master key derived from
  the password in the browser (Argon2id), per-workspace CEK enveloped to
  each member's public key (X25519); the server stores only ciphertext.
  Breaks, and would each need replacing: server-side `GET /files/search`;
  the `FileLink`/backlinks index (must be built client-side, ids stay
  cleartext metadata); the server-authoritative canvas live session (server
  becomes a dumb relay, reconciliation moves to a client-side CRDT);
  optimistic-locking conflict resolution for md/`.note`; content previews in
  email; and any server-side LLM feature — Slices 36–38 are incompatible
  with it unless the client sends plaintext to the proxy. Invitations become
  two-phase (invitee generates a keypair, an existing member envelopes the
  CEK). Password reset destroys the data unless a recovery key exists — the
  main reason products abandon E2EE.
- _Level 3 — per-scope hybrid (unscheduled):_ workspaces or folders flagged
  confidential get E2EE and lose search plus the canvas live session; the
  rest keeps full features. Avoids sacrificing the whole product for one use
  case, at the cost of two permanent code paths for persistence, sync, and
  conflict.
- **Metadata always leaks,** at every level: membership, file count, sizes,
  timestamps, the folder tree, the link graph. Filenames are themselves
  sensitive — encrypting them costs server-side alphabetical ordering. Whatever
  we ship, say this plainly to users; "we have no access to anything" would be
  false.
- _Exit (Level 1):_ content at rest is unreadable from a raw database dump, key
  material lives only in the KMS, and search still works.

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
- [x] **Slice 34 — GitHub docs sync (deferred):** mirror/divergence/writeback built on a
      dormant branch, not merged — enterprise-shaped, off-thesis (planning workspace, not
      repo mirror). Direction reset toward the assistant (Slices 36–38) and [PRODUCT.md](PRODUCT.md).
- [x] **Slice 35 — Wiki-links & backlinks:** `[[` picker in md/`.note` linking by file id, so
      renames never break; `FileLink` index behind `GET /files/:id/backlinks`; `TEXT` type removed.
- [x] **Slice 36 — Assistant foundation:** backend LLM proxy over Kimi / Moonshot (key
      server-side, model per plan), per-workspace monthly quota on the Slice 30 entitlements
      plus a per-user rate limit; skills as versioned markdown codegen'd into a catalogue
      (`brainstorm` / `grill` / `spec`); resizable chat panel with SSE streaming and a skill picker.
