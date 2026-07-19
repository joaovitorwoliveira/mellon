Status: resolved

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

- [x] A `diagram` skill exists in the skill-definitions/codegen pipeline with system instructions describing the constrained IR shape and Slice 31's 12 components.
- [x] An IR schema is defined (components + connections + layout hints), scoped to system-design diagrams only.
- [x] A validation step rejects malformed IR (e.g. a connection referencing a nonexistent component id) with a specific, actionable error.
- [x] A conversion step turns valid IR into Excalidraw elements using Slice 31's existing library element definitions (not a new component drawing system).
- [x] On validation failure, exactly one retry is attempted, re-prompting the model with the validation error as feedback.
- [x] If the retry's IR also fails validation, the pipeline returns a clear failure result rather than partially-converted output.
- [x] Covered by tests using fixture IRs: a valid system-design IR, an invalid IR that fails once then a fixed retry succeeds, and an invalid IR that fails both attempts.

## Answer

### IR schema (`type: "system-design"`)

```ts
{
  type: 'system-design',
  components: [{ id, component /* library family */, label }],
  connections: [{ from, to, label? }],
  layout: [{ id, column, row }],
}
```

`type: "user-flow"` is reserved and currently rejected with an actionable error (ticket 07).

### Where things live

- Skill: `packages/shared/src/skills/definitions/diagram.md` (+ codegen catalogue)
- Library element source of truth: `packages/shared/src/canvas-library/` (frontend re-exports)
- Validate / parse / convert: `packages/shared/src/diagram/`
- Retry orchestration: `apps/backend/.../generate-diagram.use-case.ts`

### Retry

One LLM call → validate/parse → on failure, exactly one retry with validation errors in the user message → success elements or clear `{ ok: false }` (no partial elements).

### Notes for 06 / 07

- 06: call `generateDiagramUseCase`, create a new `.canvas` only on `ok: true`, insert `elements` via existing viewport-center insert; surface `error` on failure.
- 07: extend the IR discriminator + library set; validation already rejects `user-flow` until then.
