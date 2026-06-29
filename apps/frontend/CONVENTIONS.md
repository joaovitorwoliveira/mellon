# Frontend — Feature Conventions

How every frontend feature is organized. Read this before adding a feature so the
codebase stays uniform. Features are the frontend equivalent of backend modules
(see [../backend/CONVENTIONS.md](../backend/CONVENTIONS.md)).

The stack: React 19 + Vite, TanStack Query (server state), Zustand (client/UI
state), React Router, Tailwind v4. Cross-boundary contracts come from
`@mellon/shared` — the same types the backend DTOs implement.

## Layout

Domain features live under `src/features/<name>/`. Anything shared across
features lives in `src/common/`. Features may import from `common/`; `common/`
**never** imports from a feature, and features **never** import from each other —
lift the shared piece into `common/` instead.

```
src/
  common/                       # shared across features — no feature imports it back
    ui/                         # design-system primitives (Button, Icon, ...)
    layout/                     # app shell: sidebar + main pane chrome
    api/                        # REST client base + shared TanStack Query client
      client.ts                 #   fetch wrapper (base URL, auth header, errors)
      query-client.ts           #   QueryClient instance + global defaults
    lib/                        # framework-agnostic utils (pure fns)
    hooks/                      # global React hooks (not feature-specific)
  features/
    <name>/
      <Name>.tsx                # feature entry component (composes the rest)
      components/               # presentational + container components (PascalCase)
        <Component>.tsx
      api/                      # transport: typed fetch fns, NO React
        <name>.api.ts
      hooks/                    # TanStack Query + other React hooks
        use-<name>.ts
      store/                    # Zustand store(s) — client/UI state only
        <name>.store.ts
      data/                     # mock fixtures (temporary — deleted once api/ lands)
        <name>.ts
      utils/                      # feature-local pure utils (optional)
        <name>.ts
      types/                    # feature-local TS types (not cross-boundary)
        <name>.types.ts
  main.tsx                      # root render
  App.tsx                       # router + providers
```

A feature only needs the folders it uses. Don't scaffold empty `store/` or
`data/` to match the template — add a folder when its first file exists.

## Responsibilities per layer

### Feature entry (`<Name>.tsx`)

- Composes the feature from its `components/`, wires hooks, owns nothing else.
- The single thing the router (or a parent feature) mounts.

### Components (`components/`)

- PascalCase files. Presentational where possible; data comes in via props or a
  feature hook, not by reaching into `api/` directly.
- Tailwind for styling. Design primitives shared across features live in
  `common/ui/`, not duplicated per feature.

### API (`api/`)

- The transport layer: typed `fetch` functions, one per backend operation
  (`getFolders`, `createFolder`, ...). **No React, no hooks, no Query.**
- Built on `common/api/client.ts` (base URL, auth header, error normalization).
- Request/response types come from `@mellon/shared` — never redeclare a contract
  the backend already owns.

`features/tree/api/folders.api.ts`:

```ts
import type { Folder, CreateFolderRequest } from '@mellon/shared';

import { apiClient } from '@/common/api/client';

export function getFolders(): Promise<Folder[]> {
  return apiClient.get('/folders');
}

export function createFolder(input: CreateFolderRequest): Promise<Folder> {
  return apiClient.post('/folders', input);
}
```

### Hooks (`hooks/`)

- The React binding for server state: `useQuery` / `useMutation` wrappers around
  `api/` functions. This is the **only** layer that calls `api/`.
- Own query keys, cache invalidation, and optimistic updates here. Components
  consume these hooks, never the raw `api/` functions.

`features/tree/hooks/use-folders.ts`:

```ts
import { useQuery } from '@tanstack/react-query';

import { getFolders } from '../api/folders.api';

const FOLDERS_KEY = ['folders'] as const;

export function useFolders() {
  return useQuery({ queryKey: FOLDERS_KEY, queryFn: getFolders });
}
```

### Store (`store/`)

- Zustand, for **client/UI state only** — selection, expanded nodes, open
  overlays, editor prefs. Server data lives in the Query cache, not the store.
- `persist` only the slice worth surviving a reload (prefs, navigation), never
  server data or transient overlays (the existing `mellon-workspace` store is the
  pattern).

### Data (`data/`)

- **Temporary** mock fixtures driving the UI until the matching `api/` lands.
- Each fixture is deleted in the same change that wires its real endpoint. No mock
  survives once its feature is integrated.

### Utils (`utils/`)

- Optional. Feature-local **pure** functions with no React/transport coupling
  (tree walking, formatting, mappers) — the frontend parallel of the backend's
  `core/helpers`. Utilities shared across features live in `common/lib/` instead.

### Types (`types/`)

- Feature-local TS types only (component props shared within the feature, UI
  enums, store shapes). Anything that crosses the frontend/backend boundary lives
  in `@mellon/shared`.

## Rules (inherited from global conventions)

- No `any`. Prefer `type` over `interface`. No non-null assertions without a
  comment justifying safety.
- No magic values — name constants. Early returns over nested conditionals.
- Errors fail loud with actionable messages; never swallowed. Surface query/
  mutation errors in the UI, don't `catch { return null }`.
- **No comments in code.** Names, types, and tests are the documentation. If a
  piece of code needs a comment to be understood, rename or restructure it
  instead. (Functional directives like `eslint-disable` are not comments in this
  sense and may stay when genuinely required.)
