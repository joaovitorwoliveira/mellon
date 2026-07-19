Status: resolved

# 07 — User-flow/journey diagram support

## Parent

[Assistant kickoff flow spec](../spec.md)

## Blocked by

05 — Diagram generation pipeline (system design only)
06 — Wire Diagram stage into the assistant panel

## What to build

Extend the Diagram stage beyond system-design diagrams to also support user-flow/journey diagrams. This requires a new, comparably-sized canvas component set (steps, decision branches, and whatever else a flow diagram needs) alongside Slice 31's existing system-design components, plus extending the IR schema, validation, and conversion (ticket 05) and the `diagram` skill's instructions (ticket 05/06) to support this second diagram type. This is an accepted in-scope expansion, not a deferred nice-to-have.

## Acceptance criteria

- [x] A new canvas component library for user-flow/journey diagrams exists (steps, decision branches at minimum), following the same pattern as Slice 31's system-design library (raw Excalidraw-shaped elements, insertable via the existing viewport-center-insert mechanism).
- [x] The IR schema, validation, and conversion pipeline (ticket 05) support a diagram-type discriminator distinguishing system-design IR from user-flow IR, converting each to its respective component set.
- [x] The `diagram` skill's instructions describe both diagram types and how to choose between them based on the user's request.
- [x] The assistant panel flow (ticket 06) works unchanged for user-flow diagrams — same generation, validation/retry, and canvas-insertion behavior, just a different component set.
- [x] Covered by fixture-based tests analogous to ticket 05's, for the user-flow IR shape.

## Answer

### IR discriminator

`type` is `"system-design" | "user-flow"`. Validation accepts both; each type has its own allowlist of library component ids (`SYSTEM_DESIGN_COMPONENT_IDS` vs `USER_FLOW_COMPONENT_IDS`). Mixing ids across types is rejected.

### User-flow library component ids (12)

`start`, `end`, `step`, `decision`, `input`, `output`, `wait`, `subprocess`, `note`, `success`, `failure`, `merge`

Added to `LIBRARY_PALETTE` / `LIBRARY_ITEM_ELEMENTS` / `LIBRARY_MANIFEST` alongside the existing system-design set so the canvas library panel can insert them.

### Pipeline

- Validate / convert: `packages/shared/src/diagram/` (same seams as ticket 05; `convertDiagramIrToElements` takes `DiagramIr`)
- Skill: `packages/shared/src/skills/definitions/diagram.md` (+ codegen catalogue)
- Generate / materialize: widened to `DiagramIr`; materialize prompt asks for either type as appropriate
