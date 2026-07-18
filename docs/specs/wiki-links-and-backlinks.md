# Spec — Wiki-links & backlinks (Slice 35)

Status: ready for implementation. Supersedes the Slice 35 bullets in
[../ROADMAP.md](../ROADMAP.md).

## Problem Statement

A Mellon workspace is a tree of planning documents, but the documents have no
way to point at each other. A design doc that depends on an ADR, a roadmap that
references a spec, an architecture canvas that a doc explains — today all of
these are connections the writer holds in their head. The reader has to know the tree
well enough to guess where the related file lives, and go find it by hand.

Worse, the relationship is invisible from the other side. Opening an ADR tells
you nothing about which documents depend on it, so nobody can judge the blast
radius of changing it.

Two constraints make the naive fix wrong. Files get renamed and moved
constantly while planning, so a link that stores a name or a path breaks
silently and often. And workspaces are multi-tenant with real-time
collaboration, so any "referenced by" answer has to be a cheap indexed query
rather than a scan of every file's content, and must never leak across
workspace boundaries.

Slice 37 (assistant kickoff flow) depends on this: it will generate an
interlinked document tree, and it cannot do that until the file-reference
format exists.

## Solution

Typing `[[` in a `.md` or `.note` file opens a file picker. Choosing a file
inserts a link that renders as the target's name and opens it on click.

Links are stored by file id, so renaming or moving the target changes nothing —
the link text follows the file's current name automatically, everywhere it
appears. Deleting the target renders the link in a broken state instead of
leaving a dead reference that looks live.

Every editor header gains a backlinks badge showing how many documents
reference the file you are reading; opening it lists them and clicking one
navigates there. This is backed by a server-side link index maintained on every
content write, so it stays a single indexed query.

Duplicating a folder produces a self-contained copy — links between documents
inside the copy point at the copies, not the originals. Exporting a folder as a
ZIP rewrites links to relative paths, so the exported bundle is a browsable
document set outside Mellon.

Bundled into the same slice: the `TEXT` file type is removed. `.md` becomes the
one simple text type, existing `.txt` files migrate to `.md`, and imported
`.txt` files become `.md`.

## User Stories

### Creating links

1. As a writer, I want to type `[[` in a markdown file and get a file picker, so that I can link a related document without leaving the keyboard.
2. As a writer, I want to type `[[` in a `.note` file and get the same picker, so that the gesture is identical across the editors I write in.
3. As a writer, I want the picker to filter by file name as I type, so that I can narrow to the file I mean in a few keystrokes.
4. As a writer, I want file-name matches to appear instantly, so that the picker never lags behind my typing.
5. As a writer, I want a secondary group of results matching document contents, so that I can find a file I remember by topic rather than by name.
6. As a writer, I want to link to a `.canvas` file, so that a design doc can point at the architecture diagram that illustrates it.
7. As a writer, I want to link to a `.note` file, so that link targets are not limited to markdown.
8. As a writer, I want the `[[` I typed to be replaced by the finished link, so that no trigger characters are left behind in my document.
9. As a writer, I want to dismiss the picker with Escape and keep typing, so that `[[` does not trap me when I meant to type brackets.
10. As a writer, I want to navigate the picker with arrow keys and confirm with Enter, so that linking never requires the mouse.
11. As a writer, I want the picker to show each candidate's type and folder, so that I can tell apart two files with similar names.

### Reading and following links

12. As a reader, I want a link to display the target file's name, so that I can tell what it points at without opening it.
13. As a reader, I want to click a link in markdown preview and land on the target file, so that following a reference is one action.
14. As a reader, I want to Cmd/Ctrl-click a link in markdown source mode and land on the target, so that I can follow references in the mode I write in.
15. As a reader, I want a hint that Cmd/Ctrl-click follows links, so that I can discover the gesture without being told.
16. As a reader, I want to click a link in a `.note` file and land on the target, so that the behavior matches markdown.
17. As a reader, I want the tree to expand to reveal the file I navigated to, so that I keep my bearings after following a link.
18. As a reader, I want links to render distinctly from ordinary external links, so that I can tell internal references from web links at a glance.

### Link lifecycle

19. As a writer, I want links to keep working after I rename the target, so that I can rename files freely while planning.
20. As a writer, I want link text to update to the new name everywhere, so that I never have to hunt down stale references.
21. As a writer, I want links to keep working after I move the target to another folder, so that reorganizing the tree is safe.
22. As a reader, I want a link to a deleted file to render as visibly broken, so that I am not sent to a dead end.
23. As a reader, I want a broken link to still show which file it pointed at, so that I can tell what was lost.
24. As a collaborator, I want a teammate's rename to update the link text in the document I have open, so that I am not reading stale names.

### Backlinks

25. As a reader, I want a badge showing how many documents reference the file I am reading, so that I can judge its importance before I edit it.
26. As a reader, I want to open the badge and see the referencing documents listed, so that I can explore the neighborhood of a document.
27. As a reader, I want to click a backlink entry and navigate there, so that I can traverse relationships in both directions.
28. As a reader, I want backlinks on a `.canvas` file, so that I can find the documents that explain a diagram.
29. As a reader, I want backlinks available in every markdown view mode, so that the information is not hidden when I am writing in source mode.
30. As a reader, I want each backlink entry to show the referencing file's type and folder, so that I can pick the right one from the list.
31. As a collaborator, I want backlinks to update when a teammate adds a link to the file I have open, so that the count is not stale.
32. As a reader, I want a file with no backlinks to say so plainly, so that I can trust the absence rather than suspect a bug.

### Duplication and export

33. As a writer, I want a duplicated folder's internal links to point at the copies, so that I can use a project folder as a template.
34. As a writer, I want a duplicated folder's links to outside files to keep pointing outside, so that duplication does not sever real external references.
35. As a writer, I want a folder exported as ZIP to have relative-path links, so that the bundle is browsable on GitHub, Obsidian, or VS Code.
36. As a writer, I want links to files outside the exported folder to degrade gracefully, so that the export does not contain confusing dead references.
37. As a writer, I want a single-file export to still be valid markdown, so that exporting one document never fails.

### Safety and multi-tenancy

38. As a workspace owner, I want links pointing outside my workspace to be ignored by the index, so that no file name from another tenant can ever surface in my backlinks.
39. As a workspace owner, I want the backlinks query scoped to my workspace, so that tenant isolation does not depend on a single check.
40. As a guest (read-only), I want to follow links and read backlinks, so that read-only access is still useful for navigation.
41. As a guest, I do not want the `[[` picker to appear, so that the UI does not offer me an action I cannot perform.

### Removing the `TEXT` type

42. As a writer, I want one simple text file type instead of two, so that choosing a file type is not a decision I have to think about.
43. As an existing user, I want my `.txt` files to become `.md` files with their content intact, so that nothing is lost in the change.
44. As an existing user, I want a `.txt` whose name would collide with an existing `.md` to be renamed rather than silently duplicated, so that my workspace stays in a valid state.
45. As a user importing a `.txt` file, I want it to arrive as `.md`, so that import still works after the type is gone.
46. As a user, I no longer want a "new .txt" option offered, so that the UI does not advertise a type that cannot exist.

## Implementation Decisions

### Link format

Markdown serializes as a standard markdown link with a custom scheme:
`[Name](mellon://file/<uuid>)`. No custom markdown parser is introduced —
`remark-gfm` already yields an anchor, and the existing `a` override in the
markdown preview components intercepts the scheme. This keeps exported files
valid markdown.

`.note` uses a custom BlockNote inline content spec (`createReactInlineContentSpec`,
BlockNote 0.51) registered on the existing note schema alongside the `codeBlock`
spec. Props are `{ fileId, text }`. The display prop is deliberately named
`text` so the existing `collectTextValues` walk in `computeSearchText` picks it
up for full-text search without extending its key set.

The two representations are intentionally asymmetric (markdown is serialized
text, `.note` is a structured node). The shared extractor normalizes both to the
same set of target ids before anything touches the database.

Link **sources** are `.md` and `.note` only. Link **targets** are all remaining
types, including `.canvas` — this closes the md → canvas cross-link noted as
future polish in [../CANVAS.md](../CANVAS.md). Canvas is never a source: its
text elements have no structured inline content, and a `[[` picker inside the
Excalidraw text editor would fight the canvas live session.

### Display resolution

Links render the target's **live name**, resolved by `fileId` against the
workspace tree already held in the TanStack Query cache (whole workspace,
`staleTime: Infinity`, patched by realtime). Consequences:

- Rename and move require zero writes and zero content migration. The
  alternative — rewriting every referencing document — would issue N concurrent
  writes against `contentVersion` optimistic locking on files other users may
  have open.
- A target absent from the cache renders broken. This covers deleted files and
  cross-workspace ids with no extra code.
- The text stored in content is a fallback, used to show which file a broken
  link pointed at, and to keep exports readable.

Custom link aliases are not supported. In markdown a writer can always hand-write
an ordinary markdown link instead.

### Link index

New Prisma model `FileLink`:

- `workspaceId` (denormalized), `sourceFileId`, `targetFileId`
- `@@unique([sourceFileId, targetFileId])` — one row per pair, no occurrence
  count, no snippet
- `@@index([workspaceId, targetFileId])` for the backlinks query
- both file relations `onDelete: Cascade`

**Workspace validation is mandatory, not optional hardening.** Extracted ids
come from user-controlled content. The extractor resolves candidate ids with a
`findMany` filtered by the source file's `workspaceId`; ids that do not come
back are dropped. The backlinks read path filters by `workspaceId` again.
Without this, a document pasted between workspaces would surface another
tenant's file name and type in the backlinks panel.

Rejected: a distinct "outside this workspace" link state. Rendering it would
require the backend to confirm the id exists somewhere, which is an existence
oracle for ids in other tenants. Such links render as broken, indistinguishable
from deleted.

### Recomputation coverage

Every write path that currently computes `searchText` also recomputes links.
`computeSearchText` call sites are the authoritative map of this fan-out:

- recompute: update file content, create file, duplicate file, duplicate folder,
  apply workspace starter kit
- skip: flush canvas content (canvas is not a source), update file (metadata
  only — content unchanged, and rename no longer affects links)

The content update path already holds both old and new content and already
diffs asset references this way (canvas and note orphan cleanup). Link
extraction follows the same shape: extract both sets, and skip the database
entirely when they are equal. This matters because autosave debounces at 500ms.

### Shared link codec

Two pure functions in `@mellon/shared`, siblings of `computeSearchText`:

- `extractFileLinks(type, content) → id[]`
- `rewriteFileLinks(type, content, map) → content`

Markdown is handled by regex, `.note` by a walk over inline content. Everything
central converges here: index extraction, duplicate-folder remapping, export
rewriting, and insertion.

`rewriteFileLinks` has two callers with different maps:

1. **Duplicate folder** — map is `original id → new id`, reusing the map the
   use case already builds to recreate the subtree. Links inside the duplicated
   folder point at the copies; links to files outside it are left alone. Requires
   ordering: create all files, then rewrite.
2. **Folder ZIP export** — map is `id → relative path`, producing
   `[Name](../adr/ADR-004.md)`. Targets outside the ZIP fall back to plain text.
   Single-file export is left as-is. Export is client-side and already holds the
   tree.

### API contract

`GET /files/:id/backlinks` returns the referencing files (id, name, type,
folder id). Its own TanStack Query key, fetched alongside the open file; the
header badge shows the list length.

Rejected: embedding backlinks in `GET /files/:id`, whose `staleTime` is tied to
presigned URL expiry (~50 min) and cannot be lowered without refetching content.
Rejected: lazy fetch on popover open, which leaves the badge with no count and
removes the reason for the badge.

Live updates reuse the existing `file.content.updated` realtime event: the
realtime bridge invalidates the backlinks query for the currently open file.
Coarse (any content save invalidates it) but the query is small and scoped to
one file, which is cheaper than introducing a `file.links.updated` event.

### Trigger and picker

`[[` in both editors. BlockNote's `triggerCharacter` accepts a single character,
so `.note` triggers on `[` and suppresses the menu unless the preceding
character is also `[`. Markdown requires `[[` regardless — `[` alone appears in
every ordinary markdown link.

Candidates come from both sources, mirroring the existing command palette: file
names filtered client-side against the tree cache (instant, no request), plus a
debounced "in documents" group from `GET /files/search`.

Markdown popup positioning uses the mirror-div caret measurement technique. The
measurement is isolated in its own hook, reading `editorMono` and `editorSize`
from the same prefs source the editor surface uses rather than duplicating style
values, and compensating for textarea scroll and the line-number gutter offset.
This is the most fragile part of the slice; if it proves unworkable during
implementation, the fallback is a popup anchored at a fixed position in the
editor pane — not an improvised variant.

`.note` adds a second suggestion menu controller alongside the existing slash
menu.

### Navigation

Navigation selects the target id and expands its folder path, following the
pattern already used when creating a tree node. There are no tabs — navigation
selects one file at a time.

In markdown source mode the editor is a plain textarea, so links are not
clickable by nature. Cmd/Ctrl-click derives the character offset from the click
event's `selectionStart` and tests it against the link regex — string
arithmetic, no geometry, reusing the same regex as extraction. Discoverability
needs an affordance in the editor chrome.

### Removing the `TEXT` type

The file type is inferred from the name extension and validated against the
stored type, so removing the enum value forces a real data migration — a row
cannot keep a removed enum value, and a `.txt` name cannot carry type
`MARKDOWN`.

Migration: `type TEXT → MARKDOWN`, `content { text } → { markdown }`,
`name "foo.txt" → "foo.md"`. Sibling name collisions (`notas.txt` next to
`notas.md`) are disambiguated during migration reusing the existing collision
resolution helper, logging what was renamed. The database has no unique
constraint on sibling names, but the application rejects duplicates, so leaving
them would produce a workspace the API itself refuses to modify.

Removed: the text editor and its pane, its content codec, the `txt` branches in
tree kind mapping and node building, the extension in name validation and its
hint, "new .txt" entry points in tree and palette, the `TEXT` branches of
search-text and default-content, and seeds and starter-kit references. Import of
`.txt` creates `.md`.

## Testing Decisions

A good test here asserts external behavior — given this content, which ids are
extracted; given this workspace, what does the backlinks endpoint return — and
never reaches into how extraction is implemented. Tests must survive replacing
the markdown regex with a parser, or the BlockNote spec with a different node
shape.

### Seam 1 — shared link codec (primary)

`extractFileLinks` and `rewriteFileLinks` are tested as pure data
transformations: no database, no DOM, no Nest. This is the highest available
seam and carries most of the slice's behavior, since markdown extraction,
`.note` extraction, duplicate remapping, export rewriting, and insertion all
converge on it.

Prior art: `packages/shared/src/files/duplicate-name.test.ts` (colocated
`.test.ts` for a pure files helper) and the existing `computeSearchText` spec,
which tests a shared function per file type.

Coverage: markdown links extracted and ordinary markdown/external links ignored;
`.note` inline nodes extracted; mixed content; duplicate targets collapsing to
one id; malformed and non-uuid targets ignored; rewriting hits only mapped ids
and leaves unmapped ones untouched; round-tripping content with no links is a
no-op.

### Seam 2 — files e2e (existing, extended)

Behavior that only exists with a database, added to the existing files e2e spec
rather than a new one: the index is recomputed on content save; the backlinks
endpoint returns referencing files; deleting a target cascades; **an id
belonging to another workspace is dropped from the index**; duplicating a folder
produces a copy whose internal links point at the copies.

The cross-workspace case is the security test and must exist.

Prior art: the existing files e2e spec (real Nest app plus database,
registering its own user and cleaning up after).

### Seam 3 — frontend trigger utils

Trigger detection (cursor position plus text → active query or nothing) and
Cmd/Ctrl-click hit-testing (offset plus text → target id or nothing) are pure
string functions, tested without a DOM.

Prior art: the three existing frontend tests, all pure utils
(`tree-cache.test.ts`, `note-content.test.ts`, `clone-library-elements.test.ts`).

### Explicitly not covered by automated tests

Mirror-div caret measurement and popup positioning. The frontend has no
component testing infrastructure, and adding it is its own slice. These are
verified manually across both markdown view modes, both editor font settings,
and a scrolled document. Stated rather than papered over.

### Migration

The `TEXT` migration is verified against a database dump before deploy and must
be idempotent. It is the only part of this slice that touches existing
production data.

## Out of Scope

- **Custom link aliases.** Display text always follows the target's live name.
  A later slice can add an explicit alias flag, which the `.note` spec can carry
  as a prop; markdown would need a serialization convention.
- **Occurrence counts and mention snippets** in the backlinks panel. The index
  stores one row per source-target pair. Relaxing the unique constraint later is
  cheap; showing a snippet additionally requires re-parsing source content at
  query time.
- **Unlinked mentions** (finding a file's name in prose that is not a link).
- **A dedicated backlinks side panel.** The right side is reserved for the
  assistant panel in Slice 36; claiming it now would force a tabbed rework two
  slices later.
- **Links from `.canvas` files.**
- **Replacing the markdown textarea with CodeMirror.** It would solve caret
  positioning properly and unlock source-mode syntax highlighting, but it is its
  own slice. If it is ever done, it should land before or after this one, never
  bundled with it.
- **Repairing `mellon://` links in imported external markdown.** Imported ids
  refer to files that do not exist in the target workspace and will render
  broken. Known gap.
- **A graph view.**

## Further Notes

This slice ships before the assistant slices because it defines the
file-reference format that assistant-generated documents will emit (Slice 37,
doc materialization).

The slice is large: wiki-links, backlinks, duplicate remapping, export
rewriting, and a file-type removal. If it needs to shrink, the natural cut is
export rewriting — it is purely additive, and the rewrite utility it shares with
duplicate-folder is required either way.

Removing the `TEXT` type is orthogonal to wiki-links and was bundled by explicit
decision. It carries a production data migration, a risk the rest of the slice
does not have. It does modestly simplify the link work by removing one target
type from the picker, extraction, icons, and broken-link rendering.

The link codec's markdown regex is used in four places — extraction, rewriting,
Cmd/Ctrl-click hit-testing, and insertion. It should be defined once in the
shared package and imported, never re-typed at a call site.

No issue tracker or triage label vocabulary was configured when this spec was
written, so it was published to `docs/specs/` rather than to a tracker.
