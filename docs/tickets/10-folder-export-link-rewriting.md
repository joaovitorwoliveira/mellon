# 10 — Folder export link rewriting

**Blocked by:** [02 — Shared link codec](02-shared-link-codec.md)

Source spec: [../docs/specs/wiki-links-and-backlinks.md](../docs/specs/wiki-links-and-backlinks.md)
(section "Shared link codec", caller 2).

## What to build

Exporting a folder as a ZIP rewrites Mellon links into **relative file paths**,
so the exported bundle is a browsable document set outside Mellon — links work
on GitHub, in Obsidian, in VS Code.

Without this, an exported document contains `mellon://file/<uuid>` links that
are dead everywhere, including if the user re-imports them (import assigns new
ids).

## The rule

- A link whose target is **inside the exported ZIP** becomes a relative path
  from the referencing file to the target, keeping the display text —
  `[Name](../adr/ADR-004.md)`.
- A link whose target is **outside the ZIP** cannot resolve. Degrade it to plain
  text so the export contains no confusing dead reference.
- **Single-file export is left as-is.** There is nowhere for a link to point when
  only one file is in the bundle.

Export is client-side and already has the whole workspace tree available, so
building the id-to-path map is a local operation.

## Why this ticket exists at all

It is the natural cut if the slice needs to shrink — it is purely additive and
nothing depends on it. It is kept because the rewriting utility it needs is
already required by ticket 09, so the marginal cost is small. If you are reading
this and the slice is running long, this is the one to defer.

## Acceptance criteria

### Behavior

- [ ] A folder exported as ZIP has its in-bundle links rewritten to relative
      paths.
- [ ] Relative paths are correct across nesting depth — from a file in a
      subfolder to a file in a sibling subfolder, to a parent, and to a child.
- [ ] Display text is preserved.
- [ ] Links to targets outside the exported folder degrade to plain text.
- [ ] Rewriting applies to both markdown and `.note` exports, consistent with how
      each type is currently exported.
- [ ] Single-file export leaves links untouched and still produces valid content.
- [ ] Exporting a folder with no links behaves exactly as it does today.
- [ ] Broken links (target already deleted) do not crash the export.

### Verification

- [ ] Export a folder of cross-referencing documents, unzip it, and confirm the
      links resolve in a plain markdown viewer.

### Tests

- [ ] The id-to-relative-path mapping is a pure function and is unit-tested:
      same folder, nested deeper, nested shallower, sibling branch, and target
      absent from the map.
- [ ] Tests follow the existing frontend pure-util test pattern.

## Notes for the implementer

- Use `rewriteFileLinks` from the shared codec with a map of ids to relative
  paths. This is the second of its two callers; ticket 09 is the first. If the
  map shape does not accommodate both, fix the codec rather than forking it.
- Import of external markdown containing `mellon://` links is a known gap and is
explicitly **out of scope** — imported ids refer to files that do not exist in
the target workspace and will render broken.
</content>
