Status: ready-for-agent

# 02 — Materialize stage conversation into a document

## Parent

[Assistant kickoff flow spec](../spec.md)

## Blocked by

None — can start immediately.

## What to build

On any stage (Brainstorm, Grill, Spec), a "write to document" action that runs one additional synthesis LLM call over the conversation and creates a real `.md` file in the project tree from that synthesized prose — never a raw transcript dump. Reuses the existing file-creation use-case (default content, wikilink sync already run as part of file creation). The Spec stage's document keeps the existing `spec` skill's own structure (Problem/Solution/User stories/Decisions/Out of scope/Open questions) rather than any separate template.

Stage advancement stays UI-gated only: this action is a button click, never something inferred from the model's chat output.

## Acceptance criteria

- [ ] A "write to document" action is available in the assistant panel during any of Brainstorm, Grill, or Spec.
- [ ] Triggering it runs a synthesis pass and creates a new `.md` file in the current folder/project via the existing file-creation use-case.
- [ ] The resulting document's content is synthesized prose, not a verbatim copy of the chat messages.
- [ ] For the Spec stage specifically, the materialized document follows the existing `spec` skill's 6-section structure.
- [ ] The new file appears in the tree live (existing realtime file-creation behavior), with no manual refresh needed.
- [ ] Nothing else in the assistant advances stage or skill as a side effect of this action — it only creates the document.
