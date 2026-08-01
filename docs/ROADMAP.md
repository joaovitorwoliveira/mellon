# Mellon — Roadmap

Incremental slices, each independently shippable.

**Status legend:** `[x]` done · `[~]` in progress · `[ ]` not started. See
[../apps/backend/CONVENTIONS.md](../apps/backend/CONVENTIONS.md) (backend modules)
and [../apps/frontend/CONVENTIONS.md](../apps/frontend/CONVENTIONS.md) (frontend
features) for the patterns all slices follow.

## Direction change (2026-07-21)

Mellon stops being built as a commercial product and ships as a **public
portfolio project**: free-only, open, running, no paid tier and no further
feature work.

The reason, recorded plainly because it is the most interesting part of the
project: the author — the exact target user — does not use it. Planning happens
in the IDE and the terminal, next to the code, because the code is the source of
truth and the agent is already there. Every feature Mellon offered asked the
user to leave that place and pay a toll on the way in; none of them returned
enough value to justify the toll. A destination product loses to the tools that
already hold the center of gravity.

Remaining work is scoped to what publishing requires. Nothing else.
**Target: weekend of 2026-07-25.**

### Dropped

- **Slice 38 — Assistant final refinement.** Neutral chat agent, flow clarity,
  skill renaming. Only the minimum needed for a coherent demo survives, as
  Slice 40 below.
- **Slice 39 — UI refinement pass.** Folded into Slice 40 as a light pass.
- **Slice 40 — Content confidentiality.** Envelope encryption at rest, with
  E2EE explored as levels 2 and 3. Dropped outright: it was investment against
  an enterprise objection from customers that do not exist, and its own analysis
  showed level 2 would break search, backlinks, the canvas live session and
  every server-side LLM feature.
- **GitHub docs sync** (already dormant since Slice 34). Reconsidered once more
  and rejected on practice, not theory: writing docs through Mellon means
  picking a target branch, opening an MR, approving it and pulling locally,
  when copy-paste into the working tree takes seconds. The friction exceeds the
  value.

## Slice 38 — Free-only demo mode `[~]` in progress

No paid path anywhere, and usage capped low enough that a stranger can try the
product without draining the LLM budget.

- [x] **Entitlements:** collapse to a single free tier in
      `packages/shared/src/plans/entitlements.ts`. Lower `maxLlmTokensPerMonth`
      to a demo-sized budget; keep `PAID` in the type so the gating code stays
      dormant rather than being ripped out.
- [x] **Remove upgrade paths:** `PaidPlanInterestDialog`,
      `use-paid-plan-interest-dialog`, and every entry point that offers to
      upgrade.
- [x] **Cheaper model:** official provider listing exposed no provably cheaper
      id; author kept `kimi-k2.6`; `resolveModelId` callers verified.
- _Exit:_ no upgrade affordance exists anywhere; the prepaid provider balance
  (with no auto-recharge) is the absolute spend ceiling; the per-workspace
  monthly token entitlement prevents a single workspace from draining that
  balance in one sitting. Allowance size lives in code
  (`packages/shared/src/plans/entitlements.ts`) — provisional until a complete
  kickoff flow is measured.

## Slice 39 — Portfolio copy & surface cleanup `[~]` in progress

Strip the surfaces that promise a commercial product still under active
development.

- [x] **Roadmap section:** remove `RoadmapSection` and `RoadmapFeedbackForm`
      from Settings, plus their routes and i18n keys; delete
      `docs/PUBLIC_ROADMAP.md`.
- [x] **Product copy:** revise Settings and onboarding copy across both i18n
      catalogs (`en`, `pt-BR`) so the product presents itself as what it is.
- _Exit:_ nothing in the UI implies a paid plan, a support commitment, or
  upcoming features.

## Slice 40 — Assistant flow shakedown `[~]` in progress

Run the kickoff flow end to end several times as a first-time user would, and
fix only what reads as broken or confusing. Not the refinement slice that was
dropped — the bar is "a stranger gets through it", not "it is good".

- [x] **Invalid Diagram IR:** readable failure message on generate-diagram;
      retry without restarting the conversation.
- [ ] **Quota calibration:** partial read-only Diagram measurement on workspace
      Side Lab (5,467 input + 2,926 output = 8,393 tokens, two canvases / one
      retry) was insufficient to set the allowance with confidence; author
      declined a full Brainstorm → Grill → Spec → Diagram pass this session and
      kept the provisional value in
      `packages/shared/src/plans/entitlements.ts`.
- [x] **Model:** no swap — author kept `kimi-k2.6`; valid Diagram IR on the
      observed Diagram stage only; Brainstorm, Grill, and Spec were not re-run.
- [ ] Run Brainstorm → Grill → Spec → Diagram repeatedly on the cheap model;
      fix dead ends, unclear affordances, and error/empty states.
- [ ] Light visual pass over the assistant panel and the md / note editors —
      only inconsistencies noticed during those runs.
- _Exit:_ a first-time visitor reaches a materialized document and a diagram
  canvas without help. _Not yet verified end to end._

## Slice 41 — Portfolio story `[~]` in progress

The artifact recruiters and peers actually read.

- [x] **README:** what it is, what it does, the stack, and why it is not a
      commercial product — the decision, not a feature list.
- [x] **Live URL:** production deployment linked near the top of the README.
- [x] **Screenshots:** `docs/assets/portfolio-tree-editor.png` (tree + markdown
      editor), `docs/assets/portfolio-canvas.png` (canvas with assistant
      visible), `docs/assets/portfolio-markdown-preview.png` (markdown source
      and preview).
- [ ] Keep the repo public and the deployment running.
- _Exit:_ someone landing on the repo understands the product and the reasoning
  behind stopping within two minutes. _Deployment upkeep pending._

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
- [x] **Slice 37 — Assistant kickoff flow:** staged Brainstorm → Grill → Spec → Diagram
      conversation with explicit materialize + guided handoff into wikilinked docs; Diagram stage
      emits validated IR converted server-side to Excalidraw (system design + user flow).
