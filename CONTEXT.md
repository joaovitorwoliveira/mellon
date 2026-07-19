# Mellon

Planning workspace where projects live as nested files and folders, and an
in-product assistant walks ideas through staged conversations into documents
and canvases.

## Language

**Stage**:
A named step in the assistant kickoff flow (Brainstorm, Grill, Spec, or
Diagram). A Stage is a normal multi-turn conversation governed by one Skill —
not an autonomous agent loop.
_Avoid_: phase, mode, pipeline step

**Skill**:
A versioned set of system instructions that shapes how the assistant converses
in a Stage (e.g. `brainstorm`, `grill`, `spec`, `diagram`).
_Avoid_: prompt, persona, agent, template

**Stage advance**:
Moving from one Stage to the next. Happens only through an explicit UI action
the user clicks — never inferred from model output.
_Avoid_: auto-advance, stage transition, handoff (alone)

**Materialization**:
Turning a Stage's conversation into a real project file via one synthesis pass
that produces prose (or diagram IR), not a raw transcript dump.
_Avoid_: export, save chat, dump, write-out

**Guided handoff**:
A one-click UI action after Materialization that opens the new file and
switches the assistant to the next Stage's Skill together.
_Avoid_: continue, next, auto-switch

**Doc chaining**:
Linking successive materialized documents with a `[[wikilink]]` to the prior
Stage's doc instead of copying its content.
_Avoid_: copy-forward, embed, duplicate, include

**Context sources**:
The only inputs a Stage conversation may see: chat history, the currently open
file, and explicit `@mention`s. Nothing else is fetched autonomously.
_Avoid_: project context, RAG, tool retrieval, pre-stuffed context

**Diagram IR**:
A constrained intermediate representation (components, connections, layout
hints) that the Diagram Stage emits; the backend validates it and converts it
to Excalidraw elements. The model never emits raw Excalidraw.
_Avoid_: Excalidraw JSON, canvas dump, diagram markup
