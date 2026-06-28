# Mellon — Data Model

Postgres via Prisma. Tree is an **adjacency list**; subtree/path reads use a
**recursive CTE**.

## Entities

### User

| Field        | Type        | Notes  |
| ------------ | ----------- | ------ |
| id           | uuid PK     |        |
| email        | text        | unique |
| passwordHash | text        | bcrypt |
| createdAt    | timestamptz |        |
| updatedAt    | timestamptz |        |

### Folder (self-referencing adjacency list)

| Field     | Type        | Notes                                            |
| --------- | ----------- | ------------------------------------------------ |
| id        | uuid PK     |                                                  |
| name      | text        |                                                  |
| parentId  | uuid FK?    | → Folder.id. `NULL` = root-level                 |
| ownerId   | uuid FK     | → User.id                                        |
| sortOrder | int         | sibling order within the same parent (default 0) |
| createdAt | timestamptz |                                                  |
| updatedAt | timestamptz |                                                  |

Indexes: `(ownerId, parentId)`, `(parentId)`. Cascade delete children.

### File

| Field     | Type        | Notes                            |
| --------- | ----------- | -------------------------------- |
| id        | uuid PK     |                                  |
| name      | text        |                                  |
| type      | enum        | `MARKDOWN` \| `TEXT` \| `CANVAS` |
| folderId  | uuid FK?    | → Folder.id. `NULL` = root-level |
| ownerId   | uuid FK     | → User.id                        |
| content   | jsonb       | shape depends on `type` (below)  |
| sortOrder | int         | sibling order (default 0)        |
| createdAt | timestamptz |                                  |
| updatedAt | timestamptz |                                  |

Indexes: `(ownerId, folderId)`, `(folderId)`.

## Relations

```
User 1───* Folder        (ownerId)
User 1───* File          (ownerId)
Folder 0/1───* Folder    (parentId, self-ref)   ← the tree
Folder 0/1───* File      (folderId)
```

Folders and files with `parentId/folderId = NULL` live at the user's root.

## Content persistence per file type

One `content` JSONB column. Shape is discriminated by `type` and validated
app-side via `packages/shared` types:

```ts
// TEXT
{ text: string }

// MARKDOWN  (TipTap / ProseMirror document JSON — canonical source of truth)
{ doc: ProseMirrorJSON }

// CANVAS    (Excalidraw scene)
{ elements: ExcalidrawElement[], appState: Partial<AppState>, files: BinaryFiles }
```

Notes:

- Markdown is stored as **ProseMirror JSON**, not a markdown string, to preserve
  editor fidelity. A markdown string can be derived on export. _(Open question:
  confirm — see below.)_
- Canvas is the raw Excalidraw scene; embedded image blobs (`files`) are kept
  inline in v1.

## Cross-reference (md → canvas link)

No new table. The link is a node inside the markdown's ProseMirror doc that
carries a `fileId` pointing at a `CANVAS` file. Resolved at render time. Keeps
the three types independent.

## The tree: recursive CTE

Fetch a folder's full subtree (folders) for one owner:

```sql
WITH RECURSIVE subtree AS (
  SELECT id, name, "parentId", "sortOrder", 0 AS depth
  FROM "Folder"
  WHERE id = $1 AND "ownerId" = $2
  UNION ALL
  SELECT f.id, f.name, f."parentId", f."sortOrder", s.depth + 1
  FROM "Folder" f
  JOIN subtree s ON f."parentId" = s.id
)
SELECT * FROM subtree ORDER BY depth, "sortOrder";
```

Breadcrumb (walk parents upward) uses the same pattern seeded at the node,
joining `f.id = s."parentId"`.

## Move semantics & cycle prevention

Moving a folder = update `parentId`. Before committing, reject if the target is
the node itself or any of its descendants (would create a cycle) — checked with
the subtree CTE above. Files cannot contain children, so moving a file is an
unguarded `folderId` update.

## Multiplayer readiness (not built in v1)

`ownerId` is on every owned row. A future `Workspace` entity + `workspaceId`
column generalizes ownership without reshaping the tree.

## Open questions

Tracked here and surfaced for decision before the relevant slice:

1. **Markdown storage** — ProseMirror JSON (fidelity, recommended) vs. raw
   markdown string (portability). Default: ProseMirror JSON.
2. **Sibling ordering** — integer `sortOrder` (simple, needs rebalancing on
   reorder) vs. fractional/LexoRank (drag-friendly, more code). Default: integer
   for v1.
3. **Delete semantics** — hard delete (cascade) vs. soft delete / trash.
   Default: hard delete in v1.
4. **Canvas image blobs** — inline in JSONB vs. object storage. Default: inline
   for v1; revisit if rows get large.
5. **Content size limits** — cap per-file `content` size? Default: soft app-level
   limit, decide value at impl.
