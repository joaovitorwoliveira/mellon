# Mellon — Data Model

Postgres via Prisma. Tree is an **adjacency list**; subtree/path reads use a
**recursive CTE**. A **workspace** is the tenant that owns the tree.

## Entities

### User

| Field        | Type        | Notes                                              |
| ------------ | ----------- | -------------------------------------------------- |
| id           | uuid PK     |                                                    |
| email        | text        | unique                                             |
| passwordHash | text        | bcrypt                                             |
| role         | enum        | `USER` \| `ADMIN`. Default `USER`. ADMIN = seed-only dev superuser |
| plan         | enum        | `FREE` \| `PAID`. Default `FREE`. Not enforced yet |
| createdAt    | timestamptz |                                                    |
| updatedAt    | timestamptz |                                                    |

### Workspace

| Field     | Type        | Notes                        |
| --------- | ----------- | ---------------------------- |
| id        | uuid PK     |                              |
| name      | text        |                              |
| ownerId   | uuid FK     | → User.id. The creator/owner |
| createdAt | timestamptz |                              |
| updatedAt | timestamptz |                              |

### WorkspaceMember (join: user ↔ workspace)

| Field       | Type        | Notes                   |
| ----------- | ----------- | ----------------------- |
| id          | uuid PK     |                         |
| workspaceId | uuid FK     | → Workspace.id, cascade |
| userId      | uuid FK     | → User.id, cascade      |
| createdAt   | timestamptz |                         |

Unique `(workspaceId, userId)`. Index `(userId)`. "Owner" is derived from
`Workspace.ownerId`; everyone else is a plain member. The owner also has a
membership row.

### Invitation

| Field       | Type         | Notes                                              |
| ----------- | ------------ | -------------------------------------------------- |
| id          | uuid PK      |                                                    |
| workspaceId | uuid FK      | → Workspace.id, cascade                            |
| email       | text         | lowercased; may not yet have a `User`              |
| status      | enum         | `PENDING` \| `ACCEPTED` \| `DECLINED` \| `REVOKED` |
| invitedById | uuid FK      | → User.id                                          |
| createdAt   | timestamptz  |                                                    |
| respondedAt | timestamptz? | set on accept/decline                              |

Unique partial index: one `PENDING` invite per `(workspaceId, email)`. Index
`(email, status)` for the notifications lookup.

### Folder (self-referencing adjacency list)

| Field       | Type        | Notes                                            |
| ----------- | ----------- | ------------------------------------------------ |
| id          | uuid PK     |                                                  |
| name        | text        |                                                  |
| parentId    | uuid FK?    | → Folder.id. `NULL` = root-level                 |
| workspaceId | uuid FK     | → Workspace.id, cascade                          |
| createdById | uuid FK     | → User.id (attribution only)                     |
| sortOrder   | int         | sibling order within the same parent (default 0) |
| createdAt   | timestamptz |                                                  |
| updatedAt   | timestamptz |                                                  |

Indexes: `(workspaceId, parentId)`, `(parentId)`. Cascade delete children.

### File

| Field       | Type        | Notes                            |
| ----------- | ----------- | -------------------------------- |
| id          | uuid PK     |                                  |
| name        | text        |                                  |
| type        | enum        | `MARKDOWN` \| `TEXT` \| `CANVAS` |
| folderId    | uuid FK?    | → Folder.id. `NULL` = root-level |
| workspaceId | uuid FK     | → Workspace.id, cascade          |
| createdById | uuid FK     | → User.id (attribution only)     |
| content     | jsonb       | shape depends on `type` (below)  |
| sortOrder   | int         | sibling order (default 0)        |
| createdAt   | timestamptz |                                  |
| updatedAt   | timestamptz |                                  |

Indexes: `(workspaceId, folderId)`, `(folderId)`.

## Relations

```
User 1───* WorkspaceMember *───1 Workspace     (membership)
User 1───1* Workspace (ownerId)                (owner = creator)
User 1───* Invitation (invitedById)
Workspace 1───* Invitation
Workspace 1───* Folder        (workspaceId)
Workspace 1───* File          (workspaceId)
User 1───* Folder/File        (createdById, attribution only)
Folder 0/1───* Folder    (parentId, self-ref)   ← the tree
Folder 0/1───* File      (folderId)
```

Folders and files with `parentId/folderId = NULL` live at the workspace root.

## Content persistence per file type

One `content` JSONB column. Shape is discriminated by `type` and validated
app-side via `packages/shared` types:

```ts
// TEXT
{ text: string }

// MARKDOWN  (raw markdown string — editable with # / * syntax + split preview)
{ markdown: string }

// CANVAS    (Excalidraw scene)
{ elements: ExcalidrawElement[], appState: Partial<AppState>, files: BinaryFiles }
```

Notes:

- Markdown is stored as a **raw markdown string** so the editor can show `#` /
  `*` syntax with a rendered preview beside it. ProseMirror JSON remains an
  option if we add a WYSIWYG mode later.
- Canvas is the raw Excalidraw scene; embedded image blobs (`files`) are kept
  inline in v1.

## Cross-reference (md → canvas link)

No new table. The link is a node inside the markdown's ProseMirror doc that
carries a `fileId` pointing at a `CANVAS` file. Resolved at render time. Keeps
the three types independent.

## The tree: recursive CTE

Fetch a folder's full subtree (folders) for one workspace:

```sql
WITH RECURSIVE subtree AS (
  SELECT id, name, "parentId", "sortOrder", 0 AS depth
  FROM "Folder"
  WHERE id = $1 AND "workspaceId" = $2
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

## Open questions

Tracked here and surfaced for decision before the relevant slice:

1. **Markdown storage** — raw markdown string (current) vs. ProseMirror JSON
   (WYSIWYG fidelity). Default: raw markdown string.
2. **Sibling ordering** — integer `sortOrder` (simple, needs rebalancing on
   reorder) vs. fractional/LexoRank (drag-friendly, more code). Default: integer
   for v1.
3. **Delete semantics** — hard delete (cascade) vs. soft delete / trash.
   Default: hard delete in v1.
4. **Canvas image blobs** — inline in JSONB vs. object storage. Default: inline
   for v1; revisit if rows get large.
5. **Content size limits** — cap per-file `content` size? Default: soft app-level
   limit, decide value at impl.
6. **Plan gating** — per-user vs workspace-owner plan when PAID features land.
