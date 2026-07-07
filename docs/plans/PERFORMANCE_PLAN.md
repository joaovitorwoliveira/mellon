# Mellon — Performance & Perceived-Latency Plan (Slice 27)

Plan for the implementing agent. Goal: make file/folder operations in
**production** feel as instant as they do locally, without changing infrastructure.

- Baseline infra doc: [../INFRA.md](../INFRA.md)
- Roadmap slice: [../ROADMAP.md](../ROADMAP.md) — Slice 27
- Backend conventions: [../../apps/backend/CONVENTIONS.md](../../apps/backend/CONVENTIONS.md)
- Frontend conventions: [../../apps/frontend/CONVENTIONS.md](../../apps/frontend/CONVENTIONS.md)
- Repo rule: **no code comments** — do not add comments in any changed file.

## Problem

Locally everything is instant (no network RTT, tiny payloads). In production the
backend and Postgres live on Railway (US) and the user is in Brazil, so every
HTTP hop costs a transatlantic round trip (~150ms each way).

Today **every tree mutation** (create / rename / move / delete) does:

1. the mutation request (`POST` / `PATCH` / `DELETE`), then
2. `invalidateQueries(['tree'])`, which triggers a **background refetch** of the
   whole tree = **two more requests** (`GET /folders` + `GET /files`), and only
   then does the new/updated node appear.

So a single user action pays **~3 transatlantic round trips** before the UI
updates. On top of that, `GET /files` reads the **entire `content` JSONB** of
every file from Postgres and then throws it away (the list DTO strips it).

Backend mutations themselves are already lean (single insert/update, no recursive
CTE, no S3 on file create), so the fix is about **cutting round trips and
payload**, not the mutation logic.

## Decisions already made (do not re-litigate)

- **Goal is perceived instantness**, mostly frontend. No infra migration now.
- **Optimistic level = "A"**: update the tree cache directly from the mutation's
  response instead of refetching. We accept the create still waits ~1 RTT for the
  `POST` response. We are **not** doing temporary client-side IDs (level B).
- **Content autosave (`PATCH /files/:id/content`) is out of scope** — it already
  updates the cache locally without a tree refetch.
- Also include two cheap wins: strip `content` from `GET /files`, and parallelize
  the workspace guard's DB queries.
- No formal measurement/APM. Validate by feel in production.

## Scope summary

| # | Area | File | Change |
| - | ---- | ---- | ------ |
| 1 | Frontend | `apps/frontend/src/features/explorer/hooks/use-tree.ts` | Replace tree invalidation with direct cache updates on create/rename/move/delete |
| 2 | Frontend | `apps/frontend/src/features/explorer/utils/tree-cache.ts` (new) | Pure helpers to insert/rename/move/remove a node in a `TreeNode[]` cache |
| 3 | Backend | `apps/backend/src/modules/files/files.repository.ts` | `findManyByWorkspace` omits `content` |
| 4 | Backend | `apps/backend/src/modules/files/tests/files.repository.spec.ts` | Update two assertions to expect `omit` |
| 5 | Backend | `apps/backend/src/modules/workspaces/guards/workspace-member.guard.ts` | Run the 3 guard queries in parallel |
| 6 | Docs | `docs/INFRA.md` | Record findings + geographic residual as follow-up |

---

## 1 + 2. Frontend: direct tree-cache updates (no refetch)

### Why

`invalidateQueries(['tree'])` forces a refetch of `GET /folders` + `GET /files`.
Since the mutation responses already return the authoritative entity, we can patch
the cached `TreeNode[]` directly and skip both extra requests. The acting client
does not receive its own realtime event (it is excluded via `X-Socket-Id`), so
after this change it must rely on these direct cache updates — which is exactly
what we want.

### 2. New file: `apps/frontend/src/features/explorer/utils/tree-cache.ts`

Pure functions operating on the `TreeNode[]` shape produced by `buildTree`
(see `../utils/build-tree.ts` and `../types/tree.types.ts`). No React, no
comments. Suggested API:

```ts
import type { FileDto, FolderDto } from '@mellon/shared';
import type { TreeNode } from '@/features/explorer/types/tree.types';

export function insertFolderNode(tree: TreeNode[], folder: FolderDto): TreeNode[];
export function insertFileNode(tree: TreeNode[], file: FileDto): TreeNode[];
export function renameNode(tree: TreeNode[], id: string, name: string): TreeNode[];
export function removeNode(tree: TreeNode[], id: string): TreeNode[];
export function moveNode(
  tree: TreeNode[],
  id: string,
  newParentId: string | null,
): TreeNode[];
```

Implementation notes:

- Reuse the existing `fileToNode`/folder-node mapping logic from
  `build-tree.ts`. Prefer to **export** the existing `fileToNode` helper (and a
  small `folderToNode`) from `build-tree.ts` and reuse them here rather than
  duplicating the `FileDto → FileNode` mapping.
- All functions must be **immutable** (return new arrays/objects; never mutate the
  cached tree in place — TanStack Query relies on referential changes).
- Insertion should respect sibling ordering. `buildTree` sorts siblings by
  `sortOrder` then falls back to name. New nodes come back with a real
  `sortOrder` from the API, so insert into the correct parent's `children`
  (root when `parentId`/`folderId` is null) and re-sort that sibling list the
  same way `sortSiblings` does. Simplest robust approach: locate the parent,
  append, then sort that sibling array by `sortOrder` then `name`.
- `moveNode`: remove the node from its current parent and insert under
  `newParentId` (root if null). The move response returns the updated
  `FileDto`/`FolderDto`; you may rebuild the node from it or carry the existing
  subtree (folders keep their `children`). Carrying the existing subtree is
  preferred so a moved folder keeps its descendants without a refetch.
- `renameNode` / `removeNode`: recurse into `children` to find the node by `id`.

Add a unit spec `apps/frontend/src/features/explorer/utils/tests/tree-cache.spec.ts`
covering: insert at root, insert into nested folder, rename, remove, move between
folders, and move to root.

### 1. Edit `apps/frontend/src/features/explorer/hooks/use-tree.ts`

Replace the `onSuccess` handlers so they call `qc.setQueryData(treeQueryKey(...))`
with the new helpers instead of invalidating. Keep everything else (navigation,
`setPendingRename`, `select`, conflict handling) identical.

**`useCreateFile`** (currently lines ~83–94): keep seeding the individual file
cache; replace the tree invalidation with an insert.

```ts
export function useCreateFile() {
  const qc = useQueryClient();
  const { activeWorkspaceId } = useActiveWorkspace();

  return useMutation({
    mutationFn: (body: CreateFileRequest) => filesApi.createFile(body),
    onSuccess: (file) => {
      qc.setQueryData<TreeNode[]>(treeQueryKey(activeWorkspaceId), (prev) =>
        insertFileNode(prev ?? [], file),
      );
      qc.setQueryData(fileQueryKey(activeWorkspaceId, file.id), file);
    },
  });
}
```

**`useCreateFolder`** (lines ~96–104):

```ts
    onSuccess: (folder) =>
      qc.setQueryData<TreeNode[]>(treeQueryKey(activeWorkspaceId), (prev) =>
        insertFolderNode(prev ?? [], folder),
      ),
```

**`useRenameNode`** (lines ~145–161): the rename endpoints return the updated
entity; use `renameNode(prev, vars.id, data.name)`. Keep the per-file
`invalidateQueries(fileQueryKey(...))` for non-folders (cheap, keeps editor title
fresh), or replace it with a `setQueryData` merge of `name`. Either is fine;
prefer the `setQueryData` merge to avoid a refetch.

**`useDeleteNode`** (lines ~163–180): replace tree invalidation with
`removeNode(prev, vars.id)`. Keep `removeQueries(fileQueryKey(...))` and the
`goHome()` behavior.

**`useMoveNode`** (lines ~182–205): replace tree invalidation with
`moveNode(prev, vars.id, vars.parentId)`. Keep the `expandFolders` call.

Add the import:

```ts
import {
  insertFileNode,
  insertFolderNode,
  moveNode,
  removeNode,
  renameNode,
} from '../utils/tree-cache';
import type { TreeNode } from '@/features/explorer/types/tree.types';
```

### Guardrails / gotchas

- **Do not** remove the realtime path. Other clients still receive
  `folder.created` / `file.created` / `*.updated` events and invalidate their own
  tree (`features/realtime/utils/apply-workspace-event.ts`) — leave that as is.
- The acting client is excluded from its own event (`X-Socket-Id`), so its tree is
  now kept correct **only** by these `setQueryData` updates. Make sure every
  mutation path updates the cache; a missed case will make a node appear only
  after the next full refetch.
- Tree `staleTime` is `Infinity`, so nothing will silently refetch and paper over
  a bug — test each operation manually.
- `useCreateTreeNode` (lines ~106–143) needs **no change**: it awaits
  `mutateAsync`, and the real `id`/`name` come back in the response before
  `select` / `setPendingRename` run.

---

## 3 + 4. Backend: stop reading `content` in `GET /files`

### 3. Edit `apps/backend/src/modules/files/files.repository.ts`

`findManyByWorkspace` (lines 25–33) is only consumed by the list-files use-case,
which maps through `toFileDto` and **drops `content`**. Reading the JSONB is pure
waste. Add a Prisma `omit`:

```ts
  findManyByWorkspace(workspaceId: string, folderId?: string): Promise<File[]> {
    return this.prisma.file.findMany({
      where: {
        workspaceId,
        ...(folderId === undefined ? {} : { folderId }),
      },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      omit: { content: true },
    });
  }
```

Notes:

- Prisma 7 supports `omit`. The method return type stays `Promise<File[]>`; the
  `content` field will be absent at runtime, which is fine because `toFileDto`
  never reads it. If TypeScript complains about the return type, keep the
  signature and cast, or type it as `Promise<Omit<File, 'content'>[]>` and adjust
  the `FileRepositoryContract` in `apps/backend/src/modules/files/types/index.ts`
  accordingly. Prefer the minimal change that compiles cleanly.
- Do **not** touch `findById` (single-file read still needs `content`) or the
  create/update paths.

### 4. Edit `apps/backend/src/modules/files/tests/files.repository.spec.ts`

Two assertions use exact `toHaveBeenCalledWith` and will fail. Update them to
include `omit: { content: true }`:

- "findManyByWorkspace omits the folder filter when none is given" (lines ~31–41)
- "findManyByWorkspace applies the folder filter when given" (lines ~43–53)

Example:

```ts
    expect(findMany).toHaveBeenCalledWith({
      where: { workspaceId: 'workspace-1' },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      omit: { content: true },
    });
```

---

## 5. Backend: parallelize the workspace guard queries

### Edit `apps/backend/src/modules/workspaces/guards/workspace-member.guard.ts`

Currently three DB queries run sequentially: `findRoleById` (line 37),
`findById` (line 50), `findMembership` (line 56). They are independent, so run
them in parallel with `Promise.all`, then branch on the results.

```ts
    const [role, workspace, membership] = await Promise.all([
      this.authService.findRoleById(user.userId),
      this.workspacesService.findById(workspaceId),
      this.workspacesService.findMembership(workspaceId, user.userId),
    ]);

    if (role === 'ADMIN') {
      (req as Request & { workspace: WorkspaceContext }).workspace = {
        workspaceId,
        role: null,
        isOwner: false,
        isSystemAdmin: true,
      };
      return true;
    }

    if (!workspace) {
      throw new ForbiddenException('Workspace not found or access denied');
    }

    if (!membership) {
      throw new ForbiddenException('You are not a member of this workspace');
    }

    (req as Request & { workspace: WorkspaceContext }).workspace = {
      workspaceId,
      role: membership.role,
      isOwner: membership.role === 'OWNER',
      isSystemAdmin: false,
    };

    return true;
```

Trade-off (accepted): admins now always run the workspace + membership queries
even though they short-circuit. Admins are rare; the win is one fewer sequential
round trip for every normal request. Keep the header validation (lines 29–35)
exactly as is, before the `Promise.all`.

If there is an existing guard spec, update it so the three services are all
stubbed and, if it asserts call order/counts, adjust for parallel execution.

---

## 6. Docs: update `docs/INFRA.md`

In the **"Open questions (Slice 27)"** section, record findings and check off what
this plan addresses:

- Mutation slowness was **frontend refetch amplification** (2 extra requests per
  action) + payload (`GET /files` read full JSONB) + Brazil↔US RTT — not the
  backend mutation itself.
- Fixed: direct tree-cache updates (no post-mutation refetch), `GET /files`
  omits `content`, guard queries parallelized.
- **Residual (documented, not actioned):** each mutation still waits ~1 RTT for
  its own response. Railway has **no South America region**; getting closer to
  Brazilian users would require moving to a provider with a São Paulo region
  (e.g. AWS `sa-east-1`). Leave under "Future upgrade paths".

---

## Validation (by feel, in production)

After deploy, in the production app:

1. Create a folder and a file — the node should appear **immediately** after the
   single request, with the inline rename box, no visible refetch delay.
2. Rename, move (drag), and delete nodes — each should reflect instantly.
3. Open a second browser/session in the same workspace and confirm realtime still
   syncs the other client (creates/renames/moves/deletes propagate).
4. Sanity: open a file and edit content — autosave still works and the tree is
   unaffected.

## Out of scope (do not do)

- Temporary client-side IDs / full optimistic `onMutate` with rollback (level B).
- Changes to `PATCH /files/:id/content` (content autosave) or canvas/note S3
  hydration.
- Any infra change (region move, custom domain, PgBouncer, Redis).
- APM/OpenTelemetry instrumentation.

## Suggested commits

1. `perf(backend): omit content in GET /files list + parallelize workspace guard`
2. `perf(frontend): update tree cache directly on mutations instead of refetching`
3. `docs(infra): record Slice 27 latency findings and residual follow-up`

## Definition of done

- Creating/renaming/moving/deleting nodes updates the sidebar with **one** network
  request, no follow-up `GET /folders` + `GET /files`.
- `GET /files` no longer transfers file `content`.
- Workspace guard issues its three lookups concurrently.
- All backend + frontend unit tests pass (`pnpm test` / per-app test scripts).
- `docs/INFRA.md` Slice 27 section reflects the findings and residual.
