# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase.

## Before exploring, read these

- **Feature docs under `docs/`** when the work touches that surface — e.g.
  [ASSISTANT.md](../ASSISTANT.md) for kickoff Stages / Skills / Diagram IR,
  [CANVAS.md](../CANVAS.md) for Excalidraw live session and libraries.
- **`CONTEXT.md`** at the repo root **if it exists** — project-wide glossary
  only (cross-cutting terms like workspace, file, membership). Mellon does not
  keep one today; do not invent a root `CONTEXT.md` just to hold feature-local
  vocabulary.
- **`CONTEXT-MAP.md`** at the repo root if it exists — points at one
  `CONTEXT.md` per bounded context.
- **`docs/adr/`** — read ADRs that touch the area you're about to work in.

If a listed file doesn't exist, **proceed silently**. Don't flag its absence;
don't suggest creating it upfront. The `/domain-modeling` skill creates a root
`CONTEXT.md` lazily when a _project-wide_ term is resolved — feature glossaries
belong next to their feature doc (like `ASSISTANT.md`), not at the root.

## File structure

Single-context repo (most repos), when a project-wide glossary exists:

```
/
├── CONTEXT.md                 ← cross-cutting domain only (optional / lazy)
├── docs/
│   ├── ASSISTANT.md           ← feature vocabulary (this repo)
│   ├── CANVAS.md
│   └── adr/
└── apps/
```

Multi-context repo (presence of `CONTEXT-MAP.md` at the root):

```
/
├── CONTEXT-MAP.md
├── docs/adr/                          ← system-wide decisions
└── src/
    ├── ordering/
    │   ├── CONTEXT.md
    │   └── docs/adr/                  ← context-specific decisions
    └── billing/
        ├── CONTEXT.md
        └── docs/adr/
```

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal,
a hypothesis, a test name), use the term as defined in the relevant glossary —
`docs/ASSISTANT.md` for assistant work, root `CONTEXT.md` for project-wide
terms if present. Don't drift to synonyms the glossary explicitly avoids.

If the concept you need isn't in any glossary yet, that's a signal — either
you're inventing language the project doesn't use (reconsider) or there's a
real gap (note it for `/domain-modeling`).

## Flag ADR conflicts

If your output contradicts an existing ADR, surface it explicitly rather than silently overriding:

> _Contradicts ADR-0001 (explicit-context-only assistant) — but worth reopening because…_
