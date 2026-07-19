Status: ready-for-agent

# 04 — Doc chaining via wikilink

## Parent

[Assistant kickoff flow spec](../spec.md)

## Blocked by

02 — Materialize stage conversation into a document

## What to build

When materializing a stage's document and a previous stage's document exists (e.g. materializing Grill's doc when a Brainstorm doc is the currently open file), the backend reads that previous document as input to the synthesis call (a single deterministic read, not an agentic fetch) and the new document references it via a Slice 35 `[[wikilink]]` — never by copying its text. This keeps each new document informed by the full prior lineage while avoiding stale duplicated content.

## Acceptance criteria

- [ ] Materializing a document while a previous stage's document is open as context includes that previous document's content as input to the synthesis call.
- [ ] The resulting new document's markdown contains a `[[wikilink]]` reference to the previous document, not a copy of its text.
- [ ] The `FileLink` index is updated for the new wikilink (existing Slice 35 sync-on-file-creation behavior), so backlinks work from the previous document to the new one.
- [ ] Materializing a document with no previous stage document available (e.g. starting cold in Spec) produces a normal document with no wikilink — this is not an error case.
