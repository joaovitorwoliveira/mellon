Status: ready-for-agent

# Assistant kickoff flow (Slice 37)

## Problem Statement

Today the assistant panel (Slice 36) is a single freeform chat: pick a Skill (Brainstorm, Grill, or Spec) from a picker, converse, done. Nothing connects the three Skills to each other or to the project's files — a Brainstorm conversation's conclusions live only in chat history and vanish when the user closes the panel or switches Skill. There's no way to turn a discussion into a real document, no way to carry one Stage's thinking into the next, and no way to go from a written idea to an actual architecture diagram on canvas.

## Solution

Each Skill becomes a Stage in a loosely-chained flow: Brainstorm → Grill → Spec → Diagram. A Stage is still just a normal, multi-turn conversation under one Skill's system instructions — nothing here turns it into an autonomous agent loop. What's new is that the user can, at any point, explicitly materialize the current Stage's conversation into a real `.md` document in the project (synthesized prose, not a transcript dump), and from there get a one-click guided handoff into the next Stage that opens the new document and switches the Skill together. Documents chain by wikilink (`[[...]]`) rather than by duplicating content, so nothing goes stale. The Diagram Stage is new: it generates a constrained intermediate representation that the backend validates and converts into Excalidraw elements, inserted straight onto a new canvas file the same way Slice 31's library already inserts components.

Users are never forced through the pipeline — any Stage can be entered directly (e.g. jumping straight to Spec for an idea that's already formed), and a Stage's context is always just what's visible: the chat history, the currently open file, and anything the user explicitly `@mention`s. The assistant never autonomously searches or fetches other project files.

## User Stories

1. As a user with a vague idea, I want to enter the Brainstorm Stage and answer one concrete question at a time, so that the idea gets shape before I commit anything to a document.
2. As a user who just finished a Brainstorm conversation, I want a button to write what we discussed into a real document, so that the thinking isn't lost when I close the panel.
3. As a user who materializes a Brainstorm doc, I want the resulting `.md` to read as synthesized prose, not a raw question/answer transcript, so that it's something I'd actually reread later.
4. As a user who just materialized a Stage's document, I want a single guided-handoff action that opens the new doc and switches the assistant to the next Stage's Skill in one click, so that I don't have to manually open the file and reselect a Skill myself.
5. As a user moving from Grill into Spec, I want the Grill Stage's document to carry forward whatever mattered from the Brainstorm Stage (via a link, not a copy), so that Spec can synthesize from the full history even though it only ever sees the newest document as "open file" context.
6. As a user with an idea already fully formed, I want to skip Brainstorm and Grill entirely and start straight in Spec, so that I'm not forced through stages I don't need.
7. As a user in any Stage, I want to `@mention` a specific file to pull its content into context, so that I can hand the assistant exactly what it needs without exposing the whole project.
8. As a user in any Stage, I want the assistant to only ever see my open file, my chat history, and anything I've explicitly `@mention`ed — never anything it fetched on its own — so that I always know exactly what context it's working from.
9. As a user who finished the Spec Stage, I want the resulting document to follow the existing Spec Skill's structure (Problem/Solution/User stories/Decisions/Out of scope/Open questions), so that I get one consistent, useful document rather than a mismatched template.
10. As a user ready to visualize an architecture, I want to enter the Diagram Stage from a Spec document and have it generate a system-design diagram using Mellon's existing canvas component library, so that I get a starting architecture canvas without drawing it by hand.
11. As a user who wants a user flow/journey diagram instead of a system-design diagram, I want the Diagram Stage to support that diagram type too, so that I'm not limited to architecture-only diagrams.
12. As a user, I want the Diagram Stage's output to land as normal, fully editable canvas elements on a new canvas file, so that I can immediately adjust it like anything else I'd built by hand.
13. As a user, if the assistant's diagram generation produces something invalid, I want it to get one automatic retry using the validation error as feedback before I see any failure, so that transient generation mistakes don't surface as a broken experience.
14. As a user, if diagram generation still fails after the retry, I want a clear error rather than a silently broken or half-created canvas, so that I know to try again or adjust my request.
15. As a user in the assistant picker, I want to always be able to see which Skill/Stage is currently active, so that I don't lose track of what mode the conversation is in (this is already satisfied by the existing Skill picker highlighting the active Skill — no new UI required).
16. As a user, I want Stage advancement to only ever happen through an explicit UI action I click, never inferred from something the model said in chat, so that a conversational aside can never silently jump me into a different Stage's questions (this was an observed bug in Slice 36's Brainstorm→Spec transition).

## Implementation Decisions

- **Stage vs Skill vs Stage advance vs Materialization vs Guided handoff vs Doc chaining vs Context sources**: definitions recorded in `CONTEXT.md` at the repo root; use that vocabulary throughout implementation, don't invent synonyms.
- **No agent loop.** A Stage conversation is exactly what Slice 36 already built: one Skill's system prompt governs a normal multi-turn SSE conversation. No tool-calling loop is introduced for context retrieval. If a Skill needs more than what's already visible, the expectation is the user `@mention`s it — the model does not fetch project files on its own.
- **Stage advance is UI-gated only.** The backend/frontend must never parse model output for something like "let's move to the next stage" and act on it. The only thing that changes Stage is a user clicking Materialize or Guided Handoff.
- **Materialization is a synthesis pass, not a transcript dump.** When the user triggers "write to document," the Skill runs one additional LLM call over the conversation to produce prose, then that prose (not the raw message list) becomes the new file's content, created through the existing file-creation use-case (which already runs default-content and wikilink-sync as part of file creation).
- **Doc chaining via wikilink, not duplication.** At Materialization time, the backend reads the previous Stage's document (a single deterministic read, not an agentic fetch) and passes it as input to the synthesis call, but the new document's content only references the previous one via a `[[...]]` (Slice 35 wikilink markdown link), never copies its text. This keeps every generated document downstream-informed while avoiding staleness.
- **Guided handoff** is a UI action shown after Materialization completes: it opens the newly created document in the editor (establishing it as "open file" context) and switches the assistant panel's active Skill to the next Stage in one action, rather than requiring the user to do both steps separately.
- **Spec Stage keeps its existing structure.** The already-implemented `spec` Skill's 6-section structure (Problem/Solution/User stories/Decisions/Out of scope/Open questions) is what Materialization produces for the Spec Stage. The older idea of Spec creating "a project folder with a design doc + roadmap from the Slice 32 templates" is stale roadmap language predating the `spec` Skill and should be dropped, not reconciled with it.
- **Direct Stage entry is normal, not a "skip" special case.** Any Stage can be the first one a user enters for a given idea (e.g. starting cold in Spec). There's no separate "skip" mechanism to build — this falls directly out of the existing Skill picker plus the "context sources" model (chat + open file + `@mention`).
- **Diagram Stage is a new Skill** (`diagram`), added to the existing skill-definitions/codegen pipeline alongside `brainstorm`/`grill`/`spec`. It is the first Skill whose output isn't a document but a constrained intermediate representation (IR).
- **Diagram scope covers both system-design and user-flow/journey diagrams.** This is an explicit scope expansion beyond "start with system design only": system-design diagrams reuse Slice 31's existing 12-component canvas library as-is; user-flow/journey diagrams require a new, comparably-sized set of flow-specific canvas components (steps, decision branches, etc.) to be designed and built — this is accepted as in-scope work for this slice, not deferred.
- **IR validation and retry.** The model's IR is validated by the backend before conversion. On validation failure, the backend feeds the validation error back to the model for one bounded retry. If the retry also fails validation, the failure is surfaced to the user as a clear error — no silent fallback, no partial canvas is created.
- **Diagram output targets a new canvas file**, created fresh (same materialization-style pattern as the doc stages, not inserted into whatever canvas the user happens to have open). Valid IR is converted into Excalidraw elements and inserted using the same viewport-center-insert mechanism Slice 31's component library already uses (clone with fresh ids, center at viewport, append to scene, select).
- **Context sources are exactly three:** chat history, the currently open file, and explicit `@mention`s (new: a picker triggered while typing in the assistant composer, analogous to the existing `[[` wiki-link picker in md/note editors, but for pulling a file's content into assistant context rather than inserting a link). No autonomous whole-project search or retrieval is introduced by this slice.
- **"Current stage visible"** is satisfied by the existing Slice 36 Skill picker already highlighting the active Skill. No new stage-indicator UI (e.g. a lineage breadcrumb) is in scope.
- **Candidate ADR**: the "no agent loop / explicit-context-only" decision above is a real, hard-to-reverse architectural call (rejected a tool-use-loop alternative and a pre-stuffed-context alternative) and should get an ADR recorded under `docs/adr/` — flagged here, not yet written.

## Testing Decisions

- Test at the use-case/pure-function seam, not through HTTP or UI, following this repo's existing pattern (`core/use-cases/*.use-case.ts` + co-located `.spec.ts`, no Nest DI inside use-cases).
- **Seam 1 — doc materialization use-case**: given a session's messages and a `skillId`, assert it produces a call into the existing file-creation use-case with synthesized content (not raw transcript) and a wikilink to the previous document when one is passed in. Mock the LLM adapter and the file-creation use-case; assert only on inputs/outputs, not internal calls beyond that boundary. Only test externally observable behavior — synthesized content shape and the resulting file-creation call — not prompt-string internals.
- **Seam 2 — diagram IR→Excalidraw conversion**: pure function, no DB/LLM in the test. Feed fixture IRs (valid system-design IR, valid user-flow IR, invalid IR with a bad component reference) and assert the correct Excalidraw element output or the correct validation error. This is the natural place to test the one-retry behavior too, at the use-case level that wraps this pure conversion and re-invokes the LLM adapter once on failure.
- Prior art: `apps/backend/src/modules/files/core/use-cases/write/create-file.use-case.ts` (+ its `.spec.ts`) for the file-creation seam pattern; `apps/backend/src/modules/assistant/core/use-cases/write/*.use-case.ts` for the existing SSE/session use-case pattern to extend.
- Frontend: guided handoff is thin wiring over Materialization's output (open file + switch skillId) — cover it with a hook-level test if one already exists for the equivalent skill-switching interaction in Slice 36; otherwise it's thin enough not to need a dedicated seam.

## Out of Scope

- Rewriting `spec.md`'s existing structure to match Slice 32's design-doc/roadmap templates — that idea is explicitly dropped in favor of keeping the Skill's own structure.
- Any autonomous project-wide search, retrieval, or tool-calling loop for the assistant to fetch context on its own.
- A preview/accept-or-discard step for generated diagrams — output lands directly as editable canvas elements, consistent with how Slice 31's library insert already works; Excalidraw's own undo covers "didn't want that."
- A dedicated lineage/breadcrumb UI showing how many Stages deep an idea is — the existing Skill picker highlight is considered sufficient.
- Write actions on existing files, user-authored skills, multi-user assistant sessions, and BYOK — all explicitly deferred to Slice 38 per the roadmap.
- Diagram types beyond system-design and user-flow/journey (e.g. sequence diagrams) — not raised in this round, not in scope.

## Further Notes

- The roadmap's Slice 37 entry (`docs/ROADMAP.md`) predates several of these decisions and should be updated to match this spec — in particular the "one focused LLM interaction per stage (no free-form agent loop)" line should be reworded to "one Skill governs a normal multi-turn conversation per stage, advancing only on explicit user action" (the _no-agent-loop_ intent is preserved, but "one interaction" was inaccurate for something like Grill), and the "project folder with design doc + roadmap from Slice 32 templates" line should be replaced with "existing `spec` Skill structure."
- An ADR is owed for the explicit-context-only decision (see Implementation Decisions) before or during implementation of this slice.
- Diagram scope (system-design + user-flow/journey, both in-scope) roughly doubles the size of the Diagram Stage's component-library work compared to the original "start with system design only" suggestion in the roadmap — flagging this plainly since it's a real scope/timeline increase, accepted explicitly during grilling rather than glossed over.
