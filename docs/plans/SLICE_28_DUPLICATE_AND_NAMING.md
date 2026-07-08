# Slice 28 · Plan C — Duplicate action + rename menu + sibling name collisions

Tree row context-menu improvements: add **Duplicate** (files and folders,
recursive, `_copy` suffix), confirm **Rename** from the menu, and forbid two
items with the same name in the same folder (red + warning, blocked save).

## 1. Current state

Right-click menu (`apps/frontend/src/features/explorer/components/TreeRowMenu.tsx`)
already has: **Rename** (canEdit) · **Download / Download as ZIP** · **Delete**
(canEdit).

- **Rename already works.** The menu's `Rename` calls `onRename()` →
  `startEdit(row)` in `FileTree.tsx`, which is the *exact* same inline-edit
  path as the `enter` keyboard shortcut (`SHORTCUTS.treeRename.binding = 'enter'`
  → `renameSelected` → `startEdit`). So "rename via menu = pressing Enter" is
  **already true** — this plan only asks the implementer to verify parity and
  keep the label as `Rename` (not "Edit"). No new work expected here beyond
  confirmation. The real work is Duplicate (§4–§6) and collisions (§7).
- **No Duplicate anywhere** — no backend endpoint, no UI, no hook.
- **No name-collision guard.** The Prisma schema has **no** unique constraint on
  `(workspaceId, folderId, name)` for `File` or `(workspaceId, parentId, name)`
  for `Folder` (`apps/backend/prisma/schema.prisma`). Create/rename/move/import
  all allow duplicate sibling names today. The inline editor only blocks an
  invalid *extension* (`isAllowedFileName`), not a duplicate name
  (`FileTree.tsx` `commitEdit` / `editInvalid`).

Relevant infra already in place (reuse it):
- Folder subtree read: `FoldersRepository.findSubtree` (recursive CTE).
- Files listable per folder: `FilesRepository.findManyByWorkspace(workspaceId, folderId)`.
- Name helpers in `@mellon/shared`: `splitFileName`, `fileNameStemEnd`,
  `isAllowedFileName` (`packages/shared/src/files/file-name.ts`).
- Realtime: the frontend bridge `applyWorkspaceEvent` invalidates the whole tree
  on the `default` case, so **one** `file.created`/`folder.created` event makes
  other clients refetch — no per-node event storm needed
  (`apps/frontend/src/features/realtime/utils/apply-workspace-event.ts`).
- Backend write pattern: use-cases take an optional `emitEvent?` in `deps`
  (see `apps/backend/CONVENTIONS.md` → "Realtime events").

## 2. Key decisions (made — flip if you disagree)

1. **Copy naming lives in `@mellon/shared` as a pure helper.**
   `buildCopyName({ originalName, isFolder, siblingNames })`:
   - File: insert `_copy` before the extension — `report.md` → `report_copy.md`.
   - Folder: append `_copy` — `Notes` → `Notes_copy`.
   - If the candidate already exists among `siblingNames`, append ` 2`, ` 3`, …
     (`report_copy.md`, `report_copy 2.md`, …; `Notes_copy`, `Notes_copy 2`).
   This makes Duplicate collision-proof **by construction**, which is required
   given §7 forbids duplicate names — otherwise duplicating twice would 409.
2. **Uniqueness = full `name` among *all* siblings in the same parent,
   case-insensitive.** One namespace per folder covering both files and folders
   (files always carry an extension, so a file and folder rarely collide, but a
   single rule is simpler to reason about). Case-insensitive (`report.md` blocks
   `Report.md`) matches user expectation on most filesystems. Flip to
   case-sensitive/exact if you prefer literal "exactly the same name".
3. **Enforce on the backend (authoritative) AND validate on the frontend (UX).**
   Backend throws `409 ConflictException`; frontend blocks the mutation early
   with a red field + warning so users rarely hit the 409.
4. **App-level uniqueness check, not a DB constraint (for MVP).** A Postgres
   unique index would need `COALESCE(folderId, ...)`/generated columns because
   root-level rows have `folderId = NULL` (NULLs are distinct in a unique
   index). Documented as optional hardening in §8, not built now.
5. **Duplicate emits one coarse event; acting client refetches for folders.**
   File duplicate → patch tree cache with the returned file (1 RTT, like create)
   + emit `file.created`. Folder duplicate → emit `folder.created`; the acting
   client invalidates its own tree query to pull the whole new subtree (a
   deliberate, rare 1-extra-RTT exception to the Slice 27 "patch, don't refetch"
   rule — a subtree is too complex to patch by hand).
6. **Folder duplication is orchestrated by `FilesService`.** Cloning a folder
   writes **both** `Folder` and `File` rows. `FilesService` already depends on
   `FoldersService` (`getFolder`), so it is the **acyclic** place to orchestrate
   (making `FoldersService` depend on `FilesService` would create a circular
   module dependency, which `CONVENTIONS.md` §5 forbids). `FoldersService` still
   owns `Folder` writes (exposes a subtree-clone method); `FilesService` owns
   `File` writes. The `POST /folders/:id/duplicate` route stays on
   `FoldersController` for RESTful URLs and delegates that one route to an
   injected `FilesService`. **This is the one deviation to confirm** (a
   controller calling a second module's service); the alternative is routing it
   as `POST /files/duplicate-folder/:id` on `FilesController`.

## 3. Shared (`packages/shared/src/files/`)

- Add `buildCopyName(input)` (per decision 1) — colocate in `file-name.ts` or a
  new `duplicate-name.ts`; export from `packages/shared/src/index.ts`.
- Add a pure collision helper reused by both backend and frontend, e.g.
  `nameCollides({ name, siblingNames, caseInsensitive: true })` → boolean.
- Add a `DUPLICATE_NAME_HINT` message constant (e.g. `An item with this name
  already exists in this folder.`) next to `FILE_NAME_HINT`, so backend error
  text and the frontend tooltip read identically.
- Unit tests: `_copy` insertion for each extension; folder vs file; the ` 2`/` 3`
  escalation; case-insensitive collision.

## 4. Backend — file duplicate

- **API contract** (`@mellon/shared`): none needed (no body) — it's a
  parameterless POST returning `FileWithContentDto`.
- **Route**: `POST /files/:id/duplicate` on `FilesController`
  (`RequireWorkspaceWriteGuard`, `@SocketId()`), delegating to
  `FilesService.duplicate(workspaceId, id, userId, socketId)`.
- **Repository**: reuse `findById` (returns row incl. `content`) and
  `findManyByWorkspace(workspaceId, folderId)` for sibling names; reuse
  `create`.
- **Use-case** `core/use-cases/write/duplicate-file.use-case.ts` (pure, `deps` =
  `repository` + `emitEvent?`):
  1. load source (`findById`, 404 if missing/other workspace),
  2. compute sibling names in the same `folderId`, derive name via
     `buildCopyName`,
  3. `create` a copy with the **same** `type`, `content`, recomputed
     `searchText` (`computeSearchText`), same `folderId`,
  4. emit `file.created`, return `toFileWithContentDto`.
  - Note (documented limitation): CANVAS/NOTE `content` references object-storage
    asset keys; the copy **shares** those keys (no deep asset copy). Safe for
    reads and orphan-cleanup (a key stays referenced while ≥1 file points at it).
    Deep asset duplication is out of scope (§8).
- Tests: mocked deps — duplicates content/type, name = `_copy`, escalates to
  ` 2` when `_copy` exists, emits event.

## 5. Backend — folder duplicate (subtree)

- **Route**: `POST /folders/:id/duplicate` on `FoldersController`, delegating to
  `FilesService.duplicateFolder(...)` (per decision 6). Returns the new root
  `FolderDto`.
- **`FoldersService.cloneSubtreeStructure(workspaceId, rootId, actorUserId)`**
  (Folder writes stay in FoldersModule):
  - read subtree via `findSubtree`,
  - compute the root copy name with `buildCopyName` against the root's siblings
    (same `parentId`),
  - within a transaction, recreate folders top-down, building an
    `idMap: Record<oldFolderId, newFolderId>` (root's `parentId` = original
    root's parent; descendants keep their original names),
  - return `{ root: FolderDto, idMap }`.
  - (Add a repository method for the transactional bulk-create, or compose
    existing `create` inside a `prisma.$transaction`.)
- **`FilesService.duplicateFolder(...)`**:
  - call `cloneSubtreeStructure`,
  - for every original folder id in `idMap`, list its files and `create` copies
    into the mapped new folder id (names unchanged — they don't collide, new
    folders are empty), recomputing `searchText`,
  - emit a single `folder.created` for the new root,
  - return the new root `FolderDto`.
- Wrap folder+file creation so a mid-way failure doesn't leave a half-copy
  (transaction spanning both, or compensating delete on error). Prefer one
  `$transaction` at the repository layer invoked by the orchestration.
- Tests: a 1-folder / 3-file fixture duplicates into `<name>_copy` with 3 files,
  names preserved, structure preserved, one event emitted.

## 6. Frontend — Duplicate in the menu

- **API** (`api/files.api.ts`, `api/folders.api.ts`):
  `duplicateFile(id) → POST /files/:id/duplicate` (returns `FileWithContentDto`);
  `duplicateFolder(id) → POST /folders/:id/duplicate` (returns `FolderDto`).
- **Hook** `useDuplicateNode()` in `hooks/use-tree.ts`:
  - `mutationFn`: branch on `isFolder`.
  - `onSuccess`: file → `insertFileNode` into the tree cache + set file cache
    (mirror `useCreateFile`); folder → `qc.invalidateQueries({ queryKey: treeQueryKey(activeWorkspaceId) })`
    (per decision 5). Then `select(newId)` and `expandFolders` the parent.
  - Surface errors via `toast.error(toErrorMessage(...))`.
- **Menu** (`TreeRowMenu.tsx`): add a `Duplicate` `MenuItem` (canEdit only),
  placed after `Rename`. onClick → `onClose()` then `duplicate.mutateAsync(...)`.
  Keep the `Download`/`Delete` items as-is.
- No new primitive needed (reuse `MenuItem`).

## 7. Name-collision handling

**Backend (authoritative):** add a sibling-name guard used by
`create-file`, `create-folder`, `update-file` (rename), `update-folder`
(rename), `move-file`, `move-folder`. On collision throw
`new ConflictException(DUPLICATE_NAME_HINT)`.
- Each use-case fetches sibling names for the target parent (files:
  `findManyByWorkspace(workspaceId, folderId)`; folders: filter
  `findManyByWorkspace(workspaceId)` by `parentId`, or add a
  `findManyByParent` query) and calls the shared `nameCollides` helper,
  excluding the row's own id on rename/move.
- Duplicate never trips this (names are pre-deduped via `buildCopyName`).
- Import (`use-import-files`) is out of scope for auto-dedup but should not crash
  — it will surface the 409 like any other create; note it, don't expand scope.

**Frontend (UX)** in `FileTree.tsx`:
- Compute sibling names for the editing row's parent from the in-cache tree
  (add a `utils/tree.ts` helper `siblingNames(tree, parentId, excludeId)`).
- Extend `editInvalid` to also be true when the trimmed name collides
  (case-insensitive) with a sibling. Distinguish the two reasons so the tooltip
  shows either `FILE_NAME_HINT` (bad extension) or `DUPLICATE_NAME_HINT`
  (collision). Reuse the existing red-border + tooltip markup.
- In `commitEdit`, block the mutation while the name collides (stay in edit mode,
  like the current invalid-extension early return) instead of firing a doomed
  request. Empty/unchanged name still cancels as today.

## 8. Acceptance criteria

- Right-click a file → **Duplicate** creates `<stem>_copy<ext>` beside it;
  duplicating again yields `<stem>_copy 2<ext>`.
- Right-click a folder → **Duplicate** creates `<name>_copy` containing copies of
  every descendant folder and file (names and structure preserved, content
  intact).
- Two siblings can never share a name: inline rename shows a red field + warning
  and won't save; the API rejects a colliding create/rename/move with 409.
- **Rename** from the menu behaves identically to pressing Enter (verified).
- Other connected clients see duplicates/renames appear (realtime tree refetch).
- `pnpm --filter shared test`, `pnpm --filter backend test` pass; frontend builds.

## 9. Out of scope

- Deep-copying CANVAS/NOTE object-storage assets on duplicate (copy shares keys).
- Auto-deduping names during drag-import (import still surfaces 409s).
- A DB-level unique constraint/migration (app-level check is the MVP guard).
- Duplicating across workspaces or into a different folder (duplicate stays in
  the original parent).
