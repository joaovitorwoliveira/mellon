# Mellon — Architecture

## Stack

| Layer                | Choice                                     | Why (short)                                        |
| -------------------- | ------------------------------------------ | -------------------------------------------------- |
| Monorepo             | pnpm workspaces + Turborepo                | Shared types, atomic cross-cutting changes         |
| Frontend             | Vite + React + React Router (SPA, TS)      | It's an app, not a site — no SSR/SEO need          |
| Server cache (front) | TanStack Query                             | Async server state, caching, invalidation          |
| Editor state (front) | Zustand                                    | Local, ephemeral editor state, no server coupling  |
| Styling (front)      | Tailwind v4                                | Utility-first, dark-first tokens                   |
| Markdown             | raw string + `react-markdown`/`remark-gfm` | Stored as raw markdown; source/split/preview views |
| Canvas               | `@excalidraw/excalidraw`                   | MIT, no watermark/license cost, JSON serialization |
| API style            | REST                                       | Simple CRUD; typed via shared DTOs                 |
| Backend              | NestJS                                     | Modular, DI, scales with the API surface           |
| Database             | Postgres                                   | Relational tree + JSONB content                    |
| ORM                  | Prisma 7 (+ pg adapter)                    | Typed client + migrations; raw recursive CTE       |
| Auth                 | Passport + JWT (email/password, bcrypt)    | Self-hosted, no lock-in, multi-tenant              |
| Object storage       | MinIO (dev) / S3-compatible (prod)         | Avatars + canvas assets via presigned PUT/GET      |
| Shared types         | `packages/shared`                          | One source of truth for API contracts              |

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
  `type` (`{ text }` / `{ markdown }` / Excalidraw scene), validated app-side via
  `@mellon/shared` types. Entities and columns: see
  [../apps/backend/prisma/schema.prisma](../apps/backend/prisma/schema.prisma).
- **Multi-tenant via workspaces.** A `Workspace` is the tenant that owns the
  tree; tree rows carry `workspaceId`, requests carry `X-Workspace-Id`, and
  `WorkspaceMemberGuard` scopes access. Membership and invitations are modeled,
  so the product runs solo today but is not single-player by design.
- **JWT auth, self-hosted.** No vendor lock-in or cost.
- **TanStack Query vs Zustand split.** Server data = TanStack Query. Transient
  editor state (cursor, unsaved buffer, tool selection) = Zustand. They don't
  overlap.
- **Object storage via presigned URLs.** Avatars and canvas images upload
  directly from the browser to an S3-compatible bucket (MinIO locally). Postgres
  stores object keys only; the API returns fresh presigned `GET` URLs on read.
  _Trade-off:_ Excalidraw still needs in-memory `dataURL`s — the frontend
  hydrates them after fetch.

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
  │  MD / Text / Canvas     │        │      ▼                       │
  │     editors             │        │  Prisma  ──►  Postgres       │
  └─────────────────────────┘        │   (typed + raw CTE for tree) │
                                     └──────────────────────────────┘

  Autosave: editor buffer ──debounced──► PATCH /files/:id/content
            ──► TanStack Query cache (updatedAt only; editor owns content)

  Assets: browser ──presigned PUT──► MinIO/S3
          backend signs URLs, stores object keys in Postgres
```

## Backend module boundaries

- `PrismaModule` — single Prisma client provider.
- `StorageModule` — S3-compatible client; presigned PUT/GET, head, delete. No
  Prisma table — pure infra consumed by `AuthModule` and `FilesModule`.
- `AuthModule` — register/login, JWT strategy + guard, current-user, avatar upload.
- `WorkspacesModule` — workspace create/list/switch, membership, `WorkspaceMemberGuard` (`X-Workspace-Id` scoping).
- `InvitationsModule` — invite/accept/decline via in-app notifications.
- `FoldersModule` — folder CRUD, move (cycle check), tree read (recursive CTE), workspace-scoped.
- `FilesModule` — file CRUD, move, per-type content read/update, canvas asset upload, workspace-scoped.

## Frontend structure

```
apps/frontend/src/
  app/               # router + providers
  common/            # shared across features (no feature imports it back)
    components/      #   shared UI + ui/ primitives
    api/             #   REST client base + shared Query client
    utils/           #   framework-agnostic utils
  features/
    auth/            # auth screens
    shell/           # app layout compositor
    explorer/        # folder/file tree
    editors/           # text / markdown / canvas editors
    prefs/           # theme, accent, editor preferences
    workspaces/      # workspace switch, membership, invitations
  styles/            # theme tokens (dark-first)
```

Feature and layer responsibilities: see
[../apps/frontend/CONVENTIONS.md](../apps/frontend/CONVENTIONS.md). Build order:
see [roadmap.md](roadmap.md).
