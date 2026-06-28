# Mellon — Architecture

## Stack

| Layer                | Choice                                  | Why (short)                                        |
| -------------------- | --------------------------------------- | -------------------------------------------------- |
| Monorepo             | pnpm workspaces + Turborepo             | Shared types, atomic cross-cutting changes         |
| Frontend             | Vite + React + React Router (SPA, TS)   | It's an app, not a site — no SSR/SEO need          |
| Server cache (front) | TanStack Query                          | Async server state, caching, invalidation          |
| Editor state (front) | Zustand                                 | Local, ephemeral editor state, no server coupling  |
| Markdown editor      | TipTap (ProseMirror)                    | Block-style rich editor, mature React bindings     |
| Canvas               | `@excalidraw/excalidraw`                | MIT, no watermark/license cost, JSON serialization |
| API style            | REST                                    | Simple CRUD; typed via shared DTOs                 |
| Backend              | NestJS                                  | Modular, DI, scales with the API surface           |
| Database             | Postgres                                | Relational tree + JSONB content                    |
| ORM                  | Prisma 7 (+ pg adapter)                 | Typed client + migrations; raw recursive CTE       |
| Auth                 | Passport + JWT (email/password, bcrypt) | Self-hosted, no lock-in, multiplayer-ready         |
| Shared types         | `packages/shared`                       | One source of truth for API contracts              |

## Key decisions & trade-offs

- **REST over GraphQL.** v1 is single-player CRUD over a tree. REST is less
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
- **Single `content` JSONB per file** (see [data-model.md](data-model.md)). One
  column, shape determined by `type`, validated app-side via shared types.
- **JWT auth, self-hosted.** No vendor lock-in or cost. `ownerId` everywhere
  keeps the door open for a future `workspaceId`.
- **TanStack Query vs Zustand split.** Server data = TanStack Query. Transient
  editor state (cursor, unsaved buffer, tool selection) = Zustand. They don't
  overlap.

## Data flow

```
                      HTTP (JSON, JWT bearer)
  ┌─────────────────────────┐        ┌──────────────────────────────┐
  │   Frontend (Vite SPA)   │        │       Backend (NestJS)       │
  │                         │        │                              │
  │  React Router           │        │  Controllers (REST /api/*)   │
  │  TanStack Query ◄──────────────► │      │                       │
  │     (server cache)      │  fetch │      ▼                       │
  │  Zustand                │        │  Services (domain logic)     │
  │     (editor buffers)    │        │      │                       │
  │  TipTap / Excalidraw    │        │      ▼                       │
  │     editors             │        │  Prisma  ──►  Postgres       │
  └─────────────────────────┘        │   (typed + raw CTE for tree) │
                                     └──────────────────────────────┘

  Autosave: editor buffer (Zustand) ──debounced──► PATCH /files/:id/content
            ──► TanStack Query cache update
```

## Backend module boundaries

- `PrismaModule` — single Prisma client provider.
- `AuthModule` — register/login, JWT strategy + guard, current-user.
- `UsersModule` — user record.
- `FoldersModule` — folder CRUD, move (cycle check), tree read (recursive CTE).
- `FilesModule` — file CRUD, move, per-type content read/update.

## Frontend structure (target)

```
apps/frontend/src/
  routes/            # React Router route components
  features/
    tree/            # sidebar folder/file tree
    editor-md/       # TipTap
    editor-txt/      # plain text
    editor-canvas/   # Excalidraw
  lib/api/           # REST client + TanStack Query hooks
  stores/            # Zustand stores
  components/        # shared UI primitives
  styles/            # theme tokens (dark-first)
```

See [data-model.md](data-model.md) for entities and [roadmap.md](roadmap.md) for
the build order.
