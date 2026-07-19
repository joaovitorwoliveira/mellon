Status: resolved

# 04 — Doc chaining via wikilink

## Parent

[Assistant kickoff flow spec](../spec.md)

## Blocked by

02 — Materialize stage conversation into a document

## What to build

When materializing a stage's document and a previous stage's document exists (e.g. materializing Grill's doc when a Brainstorm doc is the currently open file), the backend reads that previous document as input to the synthesis call (a single deterministic read, not an agentic fetch) and the new document references it via a Slice 35 `[[wikilink]]` — never by copying its text. This keeps each new document informed by the full prior lineage while avoiding stale duplicated content.

## Acceptance criteria

- [x] Materializing a document while a previous stage's document is open as context includes that previous document's content as input to the synthesis call.
- [x] The resulting new document's markdown contains a `[[wikilink]]` reference to the previous document, not a copy of its text.
- [x] The `FileLink` index is updated for the new wikilink (existing Slice 35 sync-on-file-creation behavior), so backlinks work from the previous document to the new one.
- [x] Materializing a document with no previous stage document available (e.g. starting cold in Spec) produces a normal document with no wikilink — this is not an error case.

## Answer

### previousDocument resolution

Frontend sends `previousDocumentId` when the explorer selection is an open `md` or `note` file (`AssistantPanel` via `indexById` + type check). Canvas / folder / no selection → omit the field (cold start).

`AssistantService.resolvePreviousDocument` does one `filesService.getFile` read. Only `MARKDOWN` / `NOTE` become a `PreviousStageDocument` (`id`, `name`, text via `computeSearchText`); other types are ignored as `null`. Missing id → `NotFoundException` from getFile.

### Wikilink format

Slice 35 markdown file link: `[DisplayName](mellon://file/<uuid>)`, using the previous file's name. Prepended deterministically onto synthesized prose before `createFile` (so FileLink sync-on-create indexes it). Prior body is synthesis input only — never copied into the new markdown.
