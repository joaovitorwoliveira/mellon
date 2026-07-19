Status: resolved

# 02 — Materialize stage conversation into a document

## Parent

[Assistant kickoff flow spec](../spec.md)

## Blocked by

None — can start immediately.

## What to build

On any stage (Brainstorm, Grill, Spec), a "write to document" action that runs one additional synthesis LLM call over the conversation and creates a real `.md` file in the project tree from that synthesized prose — never a raw transcript dump. Reuses the existing file-creation use-case (default content, wikilink sync already run as part of file creation). The Spec stage's document keeps the existing `spec` skill's own structure (Problem/Solution/User stories/Decisions/Out of scope/Open questions) rather than any separate template.

Stage advancement stays UI-gated only: this action is a button click, never something inferred from the model's chat output.

## Acceptance criteria

- [x] A "write to document" action is available in the assistant panel during any of Brainstorm, Grill, or Spec.
- [x] Triggering it runs a synthesis pass and creates a new `.md` file in the current folder/project via the existing file-creation use-case.
- [x] The resulting document's content is synthesized prose, not a verbatim copy of the chat messages.
- [x] For the Spec stage specifically, the materialized document follows the existing `spec` skill's 6-section structure.
- [x] The new file appears in the tree live (existing realtime file-creation behavior), with no manual refresh needed.
- [x] Nothing else in the assistant advances stage or skill as a side effect of this action — it only creates the document.

## Answer

### Parent folder

The materialized file is created in the same parent folder as a normal "new file" from the explorer: `resolveCreateParentId(tree, selected)` — if a folder is selected, that folder; if a file is selected, that file's parent folder; if nothing is selected, workspace root (`folderId: null`). The frontend sends `folderId`; the backend does not infer placement from open-file state.

### API

`POST /assistant/materialize` with `{ skillId, folderId?, previousDocumentId? }` → `FileWithContentDto`. Optional `previousDocumentId` is accepted and forwarded as a `previousDocument` seam for ticket 04 (doc chaining); this ticket does not read prior content or insert a wikilink.

### Synthesis

One non-streaming synthesis call (via the existing LLM stream adapter, collected to text) over the session messages. Skill-specific system prompts; Spec prompts for the six-section structure. Output is written as `{ markdown }` through `FilesService.create` → `createFileUseCase` (realtime `file.created` included). Session skill is not updated.
