# 04 — Markdown link rendering and navigation

**Blocked by:** [02 — Shared link codec](02-shared-link-codec.md)

Source spec: [../docs/specs/wiki-links-and-backlinks.md](../docs/specs/wiki-links-and-backlinks.md)
(sections "Display resolution" and "Navigation").

## What to build

A `mellon://file/<id>` link inside a markdown file renders as the target file's
name and opens that file when clicked — in preview, in split, and in source
mode.

Demoable without any of the picker work: hand-write a link into a markdown file
using a real file id, and follow it.

Note this ticket does **not** depend on ticket 03. Rendering and navigation are
entirely client-side; the index is only needed for backlinks.

## Display resolution — read this before writing code

Links render the target's **live name**, resolved by file id against the
workspace tree already held in the query cache. The whole workspace tree is
cached with an infinite stale time and kept current by realtime, so this is a
map lookup, not a fetch.

This is what makes renames free. Do not store or trust the name written in the
content for display: renaming a file must update its link text everywhere with
zero writes and zero content migration. The alternative — rewriting every
referencing document on rename — would fire concurrent writes against optimistic
locking on files other users may have open.

The display text stored in the content is a **fallback only**, used to show
which file a broken link pointed at.

A target absent from the tree cache renders broken. This covers deleted files
and cross-workspace ids with the same code path, by design. Do not try to tell
them apart.

## Source-mode clicking

Markdown source mode is a plain textarea, so links are not clickable by nature.
Use Cmd/Ctrl-click: derive the character offset from the click event's selection
start, and test that offset against the link pattern from ticket 02. This is
string arithmetic — no caret geometry, no overlays. The mirror-div measurement
belongs to ticket 06 and is not needed here.

An overlay of positioned anchors over the textarea was considered and rejected:
keeping N targets aligned through scrolling, resizing and font changes is far
more fragile than measuring one caret.

## Acceptance criteria

### Rendering

- [ ] In preview and split modes, a `mellon://file/<id>` link renders as the
      target file's current name.
- [ ] Renaming the target updates the rendered link text without editing the
      referencing document.
- [ ] Moving the target to another folder does not affect the link.
- [ ] A link whose target does not exist renders in a visibly broken state.
- [ ] A broken link still shows the display text stored in the content, so the
      reader can tell what was lost.
- [ ] Mellon links are visually distinguishable from ordinary external links.
- [ ] Ordinary markdown links and external URLs keep their existing behavior,
      including opening in a new tab.

### Navigation

- [ ] Clicking a Mellon link in preview or split opens the target file.
- [ ] Cmd/Ctrl-clicking a Mellon link in source mode opens the target file.
- [ ] A plain click in source mode does nothing special — it places the caret,
      as it does today.
- [ ] Navigation expands the tree to reveal the opened file, matching the
      behavior when a node is created.
- [ ] Clicking a broken link does not navigate and does not throw.
- [ ] Following a link from a file with unsaved changes does not lose those
      changes.

### Discoverability

- [ ] There is an affordance telling the user that Cmd/Ctrl-click follows links
      in source mode. A hidden shortcut nobody finds is not a feature.

### i18n

- [ ] All new copy — the broken-link label, the shortcut hint, any tooltip —
      exists in both `en` and `pt-BR`.

### Tests

- [ ] The source-mode hit test (character offset plus text → target id or
      nothing) is extracted as a pure function and unit-tested without a DOM,
      following the existing frontend pure-util test pattern.
- [ ] Cases covered: offset inside the link text, inside the target, before,
      after, between two adjacent links, and in content with no links.

## Notes for the implementer

- Import the link pattern from the shared codec. Do not re-type it.
- The markdown preview already overrides the anchor renderer — that is the
interception point, not a new component.
</content>
