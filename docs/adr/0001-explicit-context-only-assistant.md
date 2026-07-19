# Explicit-context-only assistant (no agent loop)

Status: accepted

## Context

Slice 37 turns Skills into Stages in a loosely-chained kickoff flow
(Brainstorm → Grill → Spec → Diagram). Each Stage needs enough project context
to be useful, but an open-ended retrieval model would make it hard for users to
know what the assistant is working from, and would be hard to reverse once
tooling and prompts assume autonomous fetches.

Two alternatives were considered:

1. **Tool-use loop** — the model calls tools to search or load project files
   until it has "enough" context.
2. **Pre-stuffed context** — the backend automatically injects a broad slice of
   the workspace (tree, recent files, linked docs) into every turn.

## Decision

A Stage conversation is exactly what Slice 36 already built: one Skill's system
prompt governs a normal multi-turn SSE chat. No tool-calling loop is introduced
for context retrieval. Context sources are exactly three — chat history, the
currently open file, and explicit `@mention`s. If a Skill needs more than what
is visible, the user `@mention`s it; the model does not fetch project files on
its own.

(Deterministic, non-agentic reads at Materialization time — e.g. loading the
previous Stage's document for Doc chaining — are allowed; they are not
autonomous context retrieval.)

## Consequences

- Users always know the assistant's inputs; context is inspectable and
  intentional.
- Product and prompts must steer people toward `@mention` rather than hoping
  the model "finds" files.
- Later RAG / tool-use / whole-project retrieval (if ever) is a deliberate
  ADR change, not an incremental prompt tweak.
- Stage advance remains UI-gated (Materialize / Guided handoff); model text
  never changes Stage.
