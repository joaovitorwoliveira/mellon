Status: ready-for-agent

# 07 — User-flow/journey diagram support

## Parent

[Assistant kickoff flow spec](../spec.md)

## Blocked by

05 — Diagram generation pipeline (system design only)
06 — Wire Diagram stage into the assistant panel

## What to build

Extend the Diagram stage beyond system-design diagrams to also support user-flow/journey diagrams. This requires a new, comparably-sized canvas component set (steps, decision branches, and whatever else a flow diagram needs) alongside Slice 31's existing system-design components, plus extending the IR schema, validation, and conversion (ticket 05) and the `diagram` skill's instructions (ticket 05/06) to support this second diagram type. This is an accepted in-scope expansion, not a deferred nice-to-have.

## Acceptance criteria

- [ ] A new canvas component library for user-flow/journey diagrams exists (steps, decision branches at minimum), following the same pattern as Slice 31's system-design library (raw Excalidraw-shaped elements, insertable via the existing viewport-center-insert mechanism).
- [ ] The IR schema, validation, and conversion pipeline (ticket 05) support a diagram-type discriminator distinguishing system-design IR from user-flow IR, converting each to its respective component set.
- [ ] The `diagram` skill's instructions describe both diagram types and how to choose between them based on the user's request.
- [ ] The assistant panel flow (ticket 06) works unchanged for user-flow diagrams — same generation, validation/retry, and canvas-insertion behavior, just a different component set.
- [ ] Covered by fixture-based tests analogous to ticket 05's, for the user-flow IR shape.
