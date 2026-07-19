Status: ready-for-agent

# 05 — Diagram generation pipeline (system design only)

## Parent

[Assistant kickoff flow spec](../spec.md)

## Blocked by

None — can start immediately.

## What to build

A new `diagram` skill (added to the existing skill-definitions/codegen pipeline alongside `brainstorm`/`grill`/`spec`) whose output is a constrained intermediate representation (IR) rather than a document — components, connections, and layout hints, scoped to system-design diagrams using Slice 31's existing 12-component canvas library. Backend validates the IR and converts valid IR into Excalidraw elements; the model never emits raw Excalidraw JSON directly.

On validation failure, the backend feeds the validation error back to the model for one bounded retry. If the retry also fails validation, this surfaces as a clear error — no silent fallback, no partial output.

This ticket is backend/pipeline-only, verified through tests and fixtures; wiring it into the assistant panel UI is ticket 06.

## Acceptance criteria

- [ ] A `diagram` skill exists in the skill-definitions/codegen pipeline with system instructions describing the constrained IR shape and Slice 31's 12 components.
- [ ] An IR schema is defined (components + connections + layout hints), scoped to system-design diagrams only.
- [ ] A validation step rejects malformed IR (e.g. a connection referencing a nonexistent component id) with a specific, actionable error.
- [ ] A conversion step turns valid IR into Excalidraw elements using Slice 31's existing library element definitions (not a new component drawing system).
- [ ] On validation failure, exactly one retry is attempted, re-prompting the model with the validation error as feedback.
- [ ] If the retry's IR also fails validation, the pipeline returns a clear failure result rather than partially-converted output.
- [ ] Covered by tests using fixture IRs: a valid system-design IR, an invalid IR that fails once then a fixed retry succeeds, and an invalid IR that fails both attempts.
