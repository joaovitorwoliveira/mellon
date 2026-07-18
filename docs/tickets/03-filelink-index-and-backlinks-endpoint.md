# 03 — `FileLink` index and backlinks endpoint

**Blocked by:** [02 — Shared link codec](02-shared-link-codec.md)

Source spec: [../docs/specs/wiki-links-and-backlinks.md](../docs/specs/wiki-links-and-backlinks.md)
(sections "Link index" and "Recomputation coverage").

## What to build

The server-side answer to "which documents reference this file?" — maintained
automatically on every content write, and exposed as a single indexed query
rather than a scan.

Demoable at the end of this ticket without any UI: create two files, put a
`mellon://file/<id>` link in one, and the backlinks endpoint for the target
returns the file that references it.

## The model

A new `FileLink` Prisma model:

- `workspaceId` (denormalized — it makes the backlinks query a single indexed
  lookup and gives the isolation filter something local to check)
- `sourceFileId`, `targetFileId`
- unique on the source–target pair — **one row per pair**, no occurrence count,
  no snippet, no position
- an index on workspace plus target, which is the shape the backlinks query uses
- both file relations cascade on delete, so deleting a file clears both the
  links it emitted and the links pointing at it

One row per pair is a deliberate choice. Showing "referenced 3 times" or a
snippet per mention would require re-parsing the source file's content at query
time. Relaxing the unique constraint later is cheap.

## Workspace isolation — this is the security requirement

Extracted ids come from **file content**, which is user-controlled. Nothing stops
a document from containing a `mellon://file/<id>` pointing at a file in a
different workspace — by pasting a document between workspaces, or deliberately.

If the index stores that edge unvalidated, the target file's backlinks panel
will list a file name and type belonging to another tenant. That is a
cross-workspace data leak.

So: when extracting, resolve candidate ids against the database filtered by the
source file's workspace, and **drop every id that does not come back**. The
backlinks read path filters by workspace again — defence in depth, not
redundancy to be optimized away.

Do not build an "exists in another workspace" state. Confirming that an id
exists somewhere is precisely the existence oracle this design avoids. Such
links simply do not enter the index, and render as broken in the UI.

## Recomputation coverage

The index drifts silently if any write path is missed. The authoritative map of
where content is written is every call site that currently computes
`searchText`. Recompute links in all of these:

- update file content
- create file (files can be created with content — templates already do this,
  and the assistant slices will do more of it)
- duplicate file
- duplicate folder
- apply workspace starter kit

Skip these, and be sure you understand why:

- flush canvas content — canvas is never a link source
- update file metadata — content is unchanged, and with links stored by id, a
  rename affects nothing

## Performance

Autosave debounces at 500ms, so this path runs often. The content update use
case already holds both the old and the new content, and already diffs asset
references this way for canvas and note orphan cleanup. Follow that same shape:
extract both link sets, compare, and **skip the database entirely when they are
equal**.

## Acceptance criteria

### Schema

- [ ] `FileLink` exists with the fields, unique constraint, index and cascade
      behavior described above.
- [ ] A migration creates it.

### Index maintenance

- [ ] Saving content that adds a link creates the corresponding row.
- [ ] Saving content that removes a link deletes the corresponding row.
- [ ] Saving content whose link set is unchanged performs no link writes.
- [ ] All five write paths listed above maintain the index.
- [ ] Deleting the target file removes rows pointing at it.
- [ ] Deleting the source file removes rows it emitted.
- [ ] A link to a file id in another workspace is **not** stored.
- [ ] A link to a nonexistent file id is not stored.
- [ ] A file linking to itself either is not stored or is excluded from its own
      backlinks — pick one and make it explicit in a test.

### Endpoint

- [ ] `GET /files/:id/backlinks` returns the files referencing the given file:
      id, name, type, and folder id for each.
- [ ] The response is scoped to the caller's workspace.
- [ ] Requesting backlinks for a file in another workspace behaves like
      requesting a nonexistent file — it must not distinguish the two.
- [ ] A file with no backlinks returns an empty result, not an error.
- [ ] Unauthenticated access is rejected.
- [ ] Guests (read-only role) can read backlinks.

### Tests

- [ ] Extend the **existing** files e2e spec rather than creating a new one.
- [ ] The cross-workspace isolation case has a dedicated e2e test. This one is
      not optional.
- [ ] Use-case logic is unit-tested with mocked dependencies, per the backend
      conventions.

## Notes for the implementer

- Follow the module layout in the backend conventions: the repository is the
  only file that touches Prisma; the service declares methods and delegates to
  use cases; use cases are pure functions taking dependencies.
- Do not add a realtime event for link changes. Ticket 08 reuses the existing
content-updated event to invalidate the client's backlinks query.
</content>
