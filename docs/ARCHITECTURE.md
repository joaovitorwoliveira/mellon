# Mellon — Architecture

## Stack

| Layer                | Choice                                     | Why (short)                                                                 |
| -------------------- | ------------------------------------------ | --------------------------------------------------------------------------- |
| Monorepo             | pnpm workspaces + Turborepo                | Shared types, atomic cross-cutting changes                                  |
| Frontend             | Vite + React 19 + React Router (SPA, TS)   | It's an app, not a site — no SSR/SEO need                                   |
| Server cache (front) | TanStack Query                             | Async server state, caching, invalidation                                   |
| Editor state (front) | Zustand                                    | Local, ephemeral editor state, no server coupling                           |
| Styling (front)      | Tailwind v4                                | Utility-first, dark-first tokens                                            |
| Markdown             | raw string + `react-markdown`/`remark-gfm` | Stored as raw markdown; source/split/preview views                          |
| Canvas               | `@excalidraw/excalidraw`                   | MIT, no watermark/license cost, JSON serialization                          |
| Note                 | `@blocknote/react`                         | WYSIWYG block editor; typed JSON blocks + assets                            |
| API style            | REST                                       | Simple CRUD; typed via shared DTOs                                          |
| Backend              | NestJS                                     | Modular, DI, scales with the API surface                                    |
| Database             | Postgres                                   | Relational tree + JSONB content                                             |
| ORM                  | Prisma 7 (+ pg adapter)                    | Typed client + migrations; raw recursive CTE                                |
| Auth                 | Passport + JWT; GitHub OAuth; Brevo mail   | Self-hosted credentials + OAuth; transactional email for verification flows |
| Object storage       | MinIO (dev) / S3-compatible (prod)         | Avatars + canvas/note assets via presigned PUT/GET                          |
| Realtime             | `socket.io` / `socket.io-client`           | Workspace mutation broadcast + presence, JWT-authed handshake               |
| Assistant LLM        | Moonshot / Kimi (server-side key)          | Proxied chat + materialize; SSE stream to the client; model tier by plan    |
| Shared types         | `packages/shared`                          | One source of truth for API contracts, skills catalogue, diagram IR         |

## Key decisions & trade-offs

- **REST over GraphQL.** v1 is simple CRUD over a tree. REST is less
  boilerplate and maps cleanly to Nest controllers. End-to-end type safety comes
  from shared DTO types in `packages/shared`. _Trade-off:_ less flexible querying
  — acceptable here; revisit if the tree UI needs ad-hoc nested queries.
- **Vite SPA, not Next.** No SSR/SEO requirements. Simpler build, faster dev.
- **Adjacency list + recursive CTE** for the tree (each node has `parentId`).
  Cheap moves/renames (one row update). _Trade-off:_ reading a full subtree costs
  a recursive CTE — negligible at personal scale. Closure tables would speed
  subtree reads but cost write complexity we don't need.
- **Prisma 7 (pg driver adapter).** Typed client + migrations. No native
  recursive CTE, so the tree query lives in one `$queryRaw` recursive CTE in a
  repository method. v7 moves the connection URL out of the schema: Migrate reads
  it from `prisma.config.ts` (env-driven), and the runtime client connects via
  `@prisma/adapter-pg` (`new PrismaClient({ adapter })`), wired in Slice 1. Chosen
  to match the v7 Prisma tooling in-editor and avoid a schema-vs-IDE mismatch.
- **Single `content` JSONB per file.** One column, shape discriminated by
  `type` (`{ markdown }` / Excalidraw scene / `{ blocks, assets,
schemaVersion }` for NOTE), validated app-side via `@mellon/shared` types.
  Entities and columns: see
  [../apps/backend/prisma/schema.prisma](../apps/backend/prisma/schema.prisma).
- **Multi-tenant via workspaces.** A `Workspace` is the tenant that owns the
  tree; tree rows carry `workspaceId`, requests carry `X-Workspace-Id`, and
  `WorkspaceMemberGuard` scopes access. Membership and invitations are modeled,
  so the product runs solo today but is not single-player by design.
- **JWT auth, self-hosted.** No vendor lock-in or cost.
- **TanStack Query vs Zustand split.** Server data = TanStack Query. Transient
  editor state (cursor, unsaved buffer, tool selection) = Zustand. They don't
  overlap.
- **Object storage via presigned URLs.** Avatars, canvas images, and note assets
  upload directly from the browser to an S3-compatible bucket (MinIO locally,
  Cloudflare R2 in production). Postgres stores object keys only; the API returns
  fresh presigned `GET` URLs on read. _Trade-off:_ Excalidraw and BlockNote still
  need in-memory URLs — the frontend hydrates them after fetch.
- **Full-text search over document content.** Postgres `tsvector`/GIN indexes
  md/NOTE body text; `GET /files/search` returns ranked snippets. The command
  palette debounces queries into an "In documents" group.
- **Wiki-links resolve by id, backlinks by index.** Links store the target's
  file id (`[Name](mellon://file/<id>)` in markdown, a `fileLink` inline node in
  `.note`), so rename and move need no content rewrite — display resolves the
  live name from the tree cache. A `FileLink` row per source-target pair is
  recomputed on every content write, with ids outside the source's workspace
  dropped; `GET /files/:id/backlinks` reads it as one indexed query. Extraction
  and rewriting live in one shared codec (`@mellon/shared` `file-links`), reused
  by duplicate-folder remapping and ZIP export.
- **Canvas has a live session; md/note retain passive sync.** Slice 29 adds
  a server-authoritative in-memory canvas scene over `socket.io`, merging
  committed Excalidraw elements and broadcasting state, awareness, and cursors
  in `canvas:<fileId>` rooms. The canvas session flushes to Postgres after a
  short debounce and on its last leave; no Yjs or Redis is used. Markdown
  and notes still use workspace mutation events plus `File.contentVersion` and
  `409` conflict resolution, with viewing/editing presence and trivial-dirty
  remote apply polish rather than simultaneous editing.
- **In-memory event fan-out, no Redis.** `RealtimeService` holds the
  `socket.io` server instance directly and emits to rooms in-process.
  _Trade-off:_ only correct for a single backend instance; swapping to Redis
  pub/sub if the backend ever scales horizontally is a change scoped to that
  one service.
- **Explicit-context assistant, no agent loop.** Chat is a normal multi-turn
  SSE conversation governed by one Skill's system prompt. Context is only
  chat history, the open file, and explicit `@mention`s — the model does not
  search or fetch project files on its own
  ([ADR-0001](adr/0001-explicit-context-only-assistant.md)). Stage advance is
  UI-gated (materialize / guided handoff). Diagram Stage emits constrained
  Diagram IR; `@mellon/shared` validates and converts it to Excalidraw using
  the canvas component libraries — the model never emits raw Excalidraw JSON.
  Vocabulary: [`ASSISTANT.md`](ASSISTANT.md).

## Data flow

```
                      HTTP (JSON, JWT bearer)
  ┌─────────────────────────┐        ┌──────────────────────────────┐
  │   Frontend (Vite SPA)   │        │       Backend (NestJS)       │
  │                         │        │                              │
  │  React Router           │        │  Controllers (REST routes)   │
  │  TanStack Query ◄──────────────► │      │                       │
  │     (server cache)      │  fetch │      ▼                       │
  │  Zustand                │        │  Services (domain logic)     │
  │     (editor buffers)    │        │      │                       │
  │  MD / Text / Note /     │        │      │                       │
  │  Canvas editors         │        │      ▼                       │
  │  realtime (socket.io-   │        │  Prisma  ──►  Postgres       │
  │   client) ◄─────────────────────►│   (typed + raw CTE for tree) │
  │   client) ◄─────────────────────►│      │                       │
  └─────────────────────────┘  WS    │      ▼                       │
                                     │  RealtimeService (socket.io) │
                                     └──────────────────────────────┘

  Autosave: editor buffer ──debounced──► PATCH /files/:id/content
            (content + expectedContentVersion; 409 on stale version)
            ──► TanStack Query cache (content + contentVersion; editor owns
                the live buffer until it saves)

  Realtime: any file/folder mutation use-case ──► RealtimeService
            .emitToWorkspace(workspaceId, event, excludeSocketId)
            ──► socket.io room "workspace:<id>" ──► other clients' bridge
            ──► setQueryData (if editor not dirty) / invalidate tree /
                presence store

  Assets: browser ──presigned PUT──► MinIO/S3
          backend signs URLs, stores object keys in Postgres

  Assistant: panel ──POST /assistant/messages (SSE)──► AssistantModule
             ──► Moonshot/Kimi ──► text deltas streamed to client
             materialize / generate-diagram ──► FilesService.create
             (markdown doc or canvas from Diagram IR) + realtime file.created
```

## Backend module boundaries

- `PrismaModule` — single Prisma client provider.
- `StorageModule` — S3-compatible client; presigned PUT/GET, head, delete. No
  Prisma table — pure infra consumed by `AuthModule` and `FilesModule`.
- `MailModule` — Brevo transactional email (`send` contract); used by `AuthModule` for verification and password flows.
- `AuthModule` — register/login, GitHub OAuth (`/auth/github`), JWT strategy + guard, email verification on signup, email change, forgot/set password, verification tokens, avatar upload.
- `WorkspacesModule` — workspace create/list/switch, membership with `OWNER` / `MEMBER` / `GUEST` roles, `WorkspaceMemberGuard` + `RequireWorkspaceWriteGuard` (`X-Workspace-Id` scoping).
- `InvitationsModule` — invite/accept/decline via in-app notifications.
- `FoldersModule` — folder CRUD, move (cycle check), tree read (recursive CTE), workspace-scoped.
- `FilesModule` — file CRUD, move, per-type content read/update, canvas/note asset upload, full-text search (`GET /files/search`), workspace-scoped.
- `FeedbackModule` — `POST /feedback`; relays product feedback to a configured inbox via `MailModule`.
- `AssistantModule` — workspace-scoped chat session + messages, SSE
  `POST /assistant/messages`, materialize doc / generate-diagram canvas,
  monthly token quota (`AssistantUsage`) and per-user rate limit. Owns
  `AssistantSession` / message rows; creates files through `FilesService`.
  LLM provider adapter is module-local (Moonshot). Skills and Diagram IR live
  in `@mellon/shared`.
- `RealtimeModule` — `socket.io` gateway (JWT-authenticated handshake,
  workspace rooms, in-memory file presence, and in-memory live canvas sessions
  in `canvas:<fileId>` rooms); exports `RealtimeService.emitToWorkspace`/
  `emitPresence`. No Prisma table — infra consumed by `FilesModule` and
  `FoldersModule` via an optional `emitEvent` use-case dependency.

## Frontend structure

```
apps/frontend/src/
  app/               # router + providers
  common/            # shared across features (no feature imports it back)
    components/      #   shared UI + ui/ primitives
    api/             #   REST client base + shared Query client
    i18n/            #   typed catalog, t(), useTranslation, Intl formatters
    utils/           #   framework-agnostic utils
  features/
    auth/            # auth screens
    shell/           # app layout compositor
    explorer/        # folder/file tree
    editors/           # text / markdown / note / canvas editors
    assistant/       # kickoff Stages panel (SSE chat, @mention, materialize)
    feedback/        # in-app product feedback (Settings › Roadmap)
    prefs/           # theme, accent, editor preferences
    workspaces/      # workspace switch, membership, invitations
    realtime/        # socket.io connection, workspace event bridge, presence
  styles/            # theme tokens (dark-first)
```

Feature and layer responsibilities: see
[../apps/frontend/CONVENTIONS.md](../apps/frontend/CONVENTIONS.md). Build order:
see [ROADMAP.md](ROADMAP.md).

**Internationalization** — UI strings in `common/i18n/catalog/` (`en` + `pt-BR`);
locale pref in `mellon-prefs` drives `useTranslation()` and the
`Accept-Language` header on API calls. Transactional email HTML is rendered in
`packages/shared/src/mail/` with the same locale. pt-BR keeps common product
loanwords in English (workspace, design system, template, …) — see frontend
CONVENTIONS.

### SPA routes

Public: `/login`, `/register`, `/forgot-password`, `/reset-password`,
`/auth/callback`, `/verify-email`, `/verify-email-change`. Authenticated users
pass `EmailVerificationGate`, then render `AppShell` at `/workspace` (tree +
editors) or `/workspace/settings/:section` (fullscreen settings). Path helpers
live in `common/utils/settings-path.ts`; the router catch-all under
`/workspace/*` rejects unknown subpaths.
