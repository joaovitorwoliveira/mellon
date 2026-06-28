# Mellon — Overview

## Vision

Mellon is a minimalist, **dark-first** personal knowledge workspace for
developers. Folders nest infinitely and hold files. v1 is **single-player**.
Aesthetic and interaction inspiration: Linear, Cursor, Notion.

## v1 scope

- **Auth** — email/password. One user owns their own tree.
- **Folder tree** — infinite nesting (folders inside folders), create / rename /
  move / delete.
- **Files** — three independent types:
  - `.md` — rich markdown editor (TipTap)
  - `.txt` — plain text
  - `canvas` — visual board (Excalidraw embed)
- **File ops** — create / rename / move / delete, content autosave.
- **Cross-reference** — insert a **link to a canvas file inside a `.md`**. This is
  the _only_ connection between file types. Nothing else is entangled.
- **Persistence** — Postgres.

## Out of scope (v1)

- Collaboration, real-time, multiplayer, presence.
- Multi-user workspaces, sharing, permissions beyond the single owner.
- Mobile / desktop apps.
- Entangled blocks between canvas and markdown (only the canvas link above).
- Version history, full-text search, AI features, plugins, public publishing.
- Any file type beyond the three listed.

## Principles

- **Doors stay open for multiplayer.** Ownership is modeled now (`ownerId`); a
  future `workspaceId` slots in without a rewrite. We do not _build_ multiplayer
  in v1.
- **The three file types stay independent.** Minimal coupling, by design.
- **Simple beats clever.** Readable, maintainable, surgical.

## Related specs

- [architecture.md](architecture.md) — stack, decisions, data flow
- [data-model.md](data-model.md) — entities, tree schema, content persistence
- [roadmap.md](roadmap.md) — incremental delivery slices
