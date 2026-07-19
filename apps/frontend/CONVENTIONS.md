# Frontend — Feature Conventions

How every frontend feature is organized. Read this before adding a feature so the
codebase stays uniform. Features are the frontend equivalent of backend modules
(see [../backend/CONVENTIONS.md](../backend/CONVENTIONS.md)).

The stack: React 19 + Vite, TanStack Query (server state), Zustand (client/UI
state), React Router, Tailwind v4. Cross-boundary contracts come from
`@mellon/shared` — the same types the backend DTOs implement.

## Layout

Domain features live under `src/features/<name>/`. Anything shared across
features lives in `src/common/`. `common/` never imports from a feature.
Domain features do not import `shell/` (the layout compositor). Cross-imports
between domain features should be rare — prefer `@mellon/shared` types or lift
shared code into `common/`.

```
src/
  app/                          # bootstrap: router + providers
    App.tsx
    main.tsx
  common/                       # shared across features — no feature imports it back
    components/                 # shared UI (ConfirmDialog, icons, UserAvatar, …)
      ui/                       #   design primitives — barrel via index.ts
    api/                        # REST client base + shared TanStack Query client
      client.ts
      query-client.ts
    i18n/                       # typed catalog, t(), useTranslation, format helpers
    utils/                      # framework-agnostic utils (pure fns)
  features/
    auth/                       # login, register, session, OAuth callback, password/email flows
    workspaces/                 # tenant, members, roles, invitations
    explorer/                   # folder/file tree navigation + CRUD
    editors/                    # file content editors
      shared/                   # cross-type editor chrome (EditorHeader, …)
      text/
      markdown/
      note/
      canvas/
    assistant/                  # kickoff Stages panel (SSE chat, skill picker, @mention, materialize)
    feedback/                   # product feedback form (Settings › Roadmap)
    prefs/                      # persisted user preferences (theme, editor)
    shell/                      # layout compositor (sidebar, palette, settings)
    realtime/                   # socket.io connection, workspace event bridge, presence, canvas live session
  styles/                       # theme tokens
```

A feature only needs the folders it uses. Don't scaffold empty folders to match
the template — add a folder when its first file exists.

Vertical slices (e.g. `editors/text/`, `editors/note/`) own their own
`components/`, `hooks/`, and `utils/` when the code is specific to that slice.

When a feature folder accumulates many components (e.g. `shell/components/settings/`),
split into subfolders and add a barrel `index.ts` per folder so imports stay short.

## Shared UI (`common/components/`)

### Design primitives (`common/components/ui/`)

Reusable building blocks for buttons, inputs, toggles, badges, navigation items,
loading skeletons, and query error states. **Import from the barrel:**

```ts
import { Button, Field, Input, Skeleton } from '@/common/components/ui';
```

Available primitives (see live catalog in Settings → Design system, admin only):

| Component                                       | Role                                                             |
| ----------------------------------------------- | ---------------------------------------------------------------- |
| `Button`                                        | Primary actions — variants: primary, secondary, ghost, danger, … |
| `IconButton`                                    | Icon-only control with optional tooltip                          |
| `Input`, `ReadOnlyField`, `Field`               | Text fields and labeled form groups                              |
| `Label`, `FieldLabel`, `FormError`              | Form labels and inline errors                                    |
| `Toggle`                                        | Binary on/off switch                                             |
| `Badge`                                         | Status and count markers                                         |
| `NavItem`                                       | Sidebar-style navigation button                                  |
| `SegmentedControl`                              | Single-choice option group                                       |
| `MenuItem`                                      | Dropdown menu action                                             |
| `Kbd`                                           | Keyboard shortcut hint                                           |
| `Tooltip`                                       | Hover label for controls                                         |
| `Skeleton`, `TreeSkeleton`, `EditorSkeleton`, … | Loading placeholders                                             |
| `QueryError`, `QueryErrorPane`                  | Failed query retry UI                                            |

**Rules:**

- Do not duplicate ad-hoc `<button>` / `<input>` markup in features — use or
  extend a primitive here first.
- Styling uses Tailwind + theme tokens from `styles/tokens.css` (see
  [docs/DESIGN.md](../../docs/DESIGN.md) for the written spec).
- New primitives get a showcase block in
  `shell/components/settings/components/design-system/DesignSystemCatalog.tsx`.

### Other shared components (`common/components/`)

Higher-level or domain-agnostic pieces that are not primitive building blocks:
`ConfirmDialog`, `ToastHost`, `ConflictBanner`, `PresenceBanner`, `icons`, etc.
Feature-specific chrome stays in the feature's own `components/`.

## Routing

Routes are declared in `app/App.tsx`. Auth gates wrap protected segments;
`WorkspaceGate` resolves the active workspace before rendering the shell.

| Path                                                                           | Screen                                      |
| ------------------------------------------------------------------------------ | ------------------------------------------- |
| `/login`, `/register`, `/forgot-password`, `/reset-password`, `/auth/callback` | Auth (public-only when signed out)          |
| `/verify-email`, `/verify-email-change`                                        | Email verification (token links from Brevo) |
| `/workspace`                                                                   | Workspace home — tree + editors             |
| `/workspace/settings/account`                                                  | Account                                     |
| `/workspace/settings/appearance`                                               | Theme and accent                            |
| `/workspace/settings/keyboard`                                                 | Keyboard shortcuts reference                |
| `/workspace/settings/editor`                                                   | Editor preferences                          |
| `/workspace/settings/workspace`                                                | Workspace name and details                  |
| `/workspace/settings/members`                                                  | Members and invitations                     |
| `/workspace/settings/about`                                                    | About Mellon                                |
| `/workspace/settings/roadmap`                                                  | Public roadmap + feedback form              |
| `/workspace/settings/design-system`                                            | Design system catalog (**admin only**)      |

Settings is **URL-driven**, not Zustand overlay state: the active section
comes from the path (`common/utils/settings-path.ts`); navigation helpers live
in `shell/hooks/use-settings-navigation.ts`. The command palette remains a
transient overlay in `overlays.store`. Bare `/workspace/settings` redirects to
`/workspace/settings/account`; unknown subpaths under `/workspace/*` fall back
to `/workspace`.

## Responsibilities per layer

### Feature entry (`<Name>.tsx`)

- Composes the feature from its `components/`, wires hooks, owns nothing else.
- The single thing the router (or a parent feature) mounts.

### Components (`components/`)

- PascalCase files. Presentational where possible; data comes in via props or a
  feature hook, not by reaching into `api/` directly.
- Tailwind for styling. Design primitives shared across features live in
  `common/components/ui/` (import from `@/common/components/ui`), not duplicated
  per feature. See **Shared UI** above.

### API (`api/`)

- The transport layer: typed `fetch` functions, one per backend operation
  (`getFolders`, `createFolder`, ...). **No React, no hooks, no Query.**
- Built on `common/api/client.ts` (base URL, auth header, error normalization).
  Presigned object uploads (avatars, canvas assets, note assets) use `fetch` directly against
  the signed URL returned by the API — bytes never go through `apiClient`.
  Assistant chat streaming (`POST /assistant/messages`) is also a direct `fetch`
  against the SSE endpoint — the transport yields `AssistantStreamEvent`s; it
  does not return a single JSON body via `apiClient`.
- Request/response types come from `@mellon/shared` — never redeclare a contract
  the backend already owns.

`features/explorer/api/folders.api.ts`:

```ts
import type { CreateFolderRequest, Folder } from '@mellon/shared';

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

`features/explorer/hooks/use-tree.ts`:

```ts
import { useQuery } from '@tanstack/react-query';

import { getFolders } from '../api/folders.api';

const FOLDERS_KEY = ['folders'] as const;

export function useFolders() {
  return useQuery({ queryKey: FOLDERS_KEY, queryFn: getFolders });
}
```

### Store (`store/`)

- Zustand, for **client/UI state only** — selection, expanded nodes, transient
  overlays (e.g. command palette), editor prefs. Settings open/section state
  lives in the URL, not the store. Server data lives in the Query cache, not
  the store.
- `persist` only the slice worth surviving a reload (prefs, navigation), never
  server data or transient overlays (`mellon-prefs`, `mellon-navigation` stores).

### Utils (`utils/`)

- Optional. Feature-local **pure** functions with no React/transport coupling
  (tree walking, formatting, mappers) — the frontend parallel of the backend's
  `core/helpers`. Utilities shared across features live in `common/utils/` instead.
- Cross-feature coordination that doesn't fit React state as a module-scope
  registry lives in `common/utils/` too — e.g. `force-save.ts`
  (`forceSaveRegistry`, ⌘S flushes the focused editor's pending autosave) and
  `dirty-registry.ts` (`dirtyRegistry`, lets the realtime event bridge check
  "is this file's editor dirty right now?" without lifting that state into
  Zustand). Plain `Map<fileId, callback>` modules, registered/unregistered via
  a `useEffect`.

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

## User-facing text

No rendered string literals in features — always `t('namespace.key')` from
`useTranslation()` (`common/i18n`). Namespacing mirrors feature folders
(`explorer.tree.newFolder`, `settings.account.title`, `auth.login.submit`).
Every new key goes into **both** `common/i18n/catalog/en.ts` (source of truth)
and `common/i18n/catalog/pt-BR.ts` — TypeScript enforces parity, so a missing
or extra key in either file is a compile error. Pure utils and non-React data
(`common/utils/`, feature `constants/`) that feed translated UI take or return
a `TranslationKey` / accept a `t` function rather than hardcoding an English
string themselves. Route every date, number, and relative-time string through
the `common/i18n/format` helpers instead of ad-hoc `Intl` calls or string
templates, so they stay locale-aware. Content that is user **data** (file
contents, workspace names, canvas library shapes) is never translated — only
UI chrome.

### Locale plumbing

- **UI locale** lives in `features/prefs/store/app-prefs.store.ts` (`locale`,
  persisted in `mellon-prefs`). `I18nProvider` supplies it to `useTranslation()`.
- **API locale** — `common/api/client.ts` sends `Accept-Language` on every
  request from the same pref. Backend `@RequestLocale()` reads it for
  transactional email and locale-sensitive writes (e.g. workspace starter kit).
- **Supported locales** — `en` and `pt-BR`, defined in `@mellon/shared`
  (`SUPPORTED_LOCALES`, `DEFAULT_LOCALE`).

### pt-BR loanwords (do not translate)

Brazilian Portuguese copy mixes natural Portuguese with English product terms
that developers already use untranslated. In `pt-BR.ts`, keep these **identical
to the English catalog** (or to the established English form), even when a
literal Portuguese translation exists:

| Term                        | Example (keep)                                   | Avoid                        |
| --------------------------- | ------------------------------------------------ | ---------------------------- |
| workspace                   | "Criar workspace"                                | "espaço de trabalho"         |
| design system               | Settings nav: "Design system"                    | "sistema de design"          |
| roadmap                     | Settings nav: "Roadmap"                          | "roteiro"                    |
| template                    | "Novo a partir de template", section "Templates" | "modelo"                     |
| canvas                      | file kind, "Novo canvas"                         | "quadro"                     |
| markdown                    | file kind, editor labels                         | —                            |
| preview                     | view mode, appearance preview                    | "pré-visualização"           |
| design doc                  | dev-doc template label                           | "doc de design"              |
| feature / improvement / bug | feedback type labels                             | "funcionalidade", "melhoria" |
| feedback                    | "Enviar feedback"                                | —                            |
| login                       | "Voltar ao login"                                | —                            |
| upgrade                     | plan CTAs                                        | —                            |
| editor                      | settings section                                 | —                            |
| ADR / RFC / postmortem      | template labels (acronyms)                       | —                            |
| skill / stage names         | Brainstorm, Grill, Spec, Diagram (picker labels) | translating Stage names      |

When adding a new key, ask: is this a **product noun** the audience already
says in English? If yes, keep English in `pt-BR.ts`. Surrounding grammar stays
Portuguese ("Novo canvas", not "New canvas" wholesale).

### What stays English-only

- **Third-party editor UI** (BlockNote slash menu, Excalidraw toolbar) — library
  defaults; localization would need per-library locale config.
- **Design system catalog** (`DesignSystemCatalog.tsx`) — admin dev tool; section
  chrome is translated, showcase labels stay English.
- **Internal product-feedback email** to the Mellon team — always English.
- **Dev-doc template bodies** (ADR/RFC markdown skeletons) — English technical
  prose; only UI labels/descriptions around them are localized.
