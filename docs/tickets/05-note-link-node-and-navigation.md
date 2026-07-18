# 05 — `.note` link node and navigation

**Blocked by:** [02 — Shared link codec](02-shared-link-codec.md)

Source spec: [../docs/specs/wiki-links-and-backlinks.md](../docs/specs/wiki-links-and-backlinks.md)
(sections "Link format" and "Display resolution").

Runs in parallel with [04](04-markdown-link-rendering-and-navigation.md) — they
do not touch each other.

## What to build

The `.note` editor gains a Mellon file link: a structured inline node that
renders the target file's name and opens that file on click.

Demoable by inserting a link node programmatically (or via the picker once
ticket 07 lands) and clicking it.

## The node

A custom BlockNote inline content spec, registered on the existing note schema
alongside the code block spec already there. BlockNote is on 0.51, which
provides a React inline content spec factory.

Props are `fileId` and `text`.

**Name the display prop `text` deliberately.** The existing search-text
computation walks note content collecting strings under text-bearing keys. Using
`text` means link labels are picked up by full-text search for free, with no
change to that walk. Any other prop name silently drops link text out of search.

The node must be **atomic** — the user cannot put a caret inside it and corrupt
the file id by typing. This is the main reason a custom spec was chosen over
reusing BlockNote's built-in link with a `mellon://` href: the built-in link
renders its own anchor that cannot be styled for a broken state, and its link
toolbar lets the user edit the raw href.

## Display resolution

Same rule as markdown, and for the same reasons: render the target's **live
name**, resolved by file id against the workspace tree in the query cache. The
stored `text` prop is a fallback used only when the target cannot be resolved.

A target absent from the cache renders broken. Deleted files and
cross-workspace ids are indistinguishable here by design — do not try to tell
them apart.

## Acceptance criteria

### The node

- [ ] The inline content spec is registered on the note schema and its types
      flow through the existing editor and block type aliases.
- [ ] The node stores `fileId` and `text`.
- [ ] The node is atomic — it selects and deletes as a unit, and the user cannot
      type inside it.
- [ ] A note document containing link nodes round-trips through save and reload
      unchanged.
- [ ] Existing note documents without link nodes continue to load without error.

### Rendering

- [ ] A link node renders the target file's current name.
- [ ] Renaming the target updates the rendered text without editing the note.
- [ ] Moving the target does not affect the link.
- [ ] A node whose target does not exist renders in a visibly broken state,
      still showing the stored text.
- [ ] Link nodes are visually distinguishable from ordinary text and from
      BlockNote's built-in links.
- [ ] Rendering is correct in both light and dark theme.

### Navigation

- [ ] Clicking a link node opens the target file.
- [ ] Navigation expands the tree to reveal the opened file.
- [ ] Clicking a broken link node does not navigate and does not throw.
- [ ] Navigating away from a note with unsaved changes does not lose them.

### Search

- [ ] The text of a link node is included in the file's computed search text, so
      the command palette's document search can match on it.

### Read-only

- [ ] Guests can click link nodes and navigate.
- [ ] Guests cannot delete or alter link nodes.

### i18n

- [ ] All new copy exists in both `en` and `pt-BR`.

### Tests

- [ ] Ticket 02's extraction already covers reading ids out of note content.
      If the node shape you build differs from what that codec expects,
      **fix the codec and its tests** — do not add a second parser here.

## Notes for the implementer

- The note editor already registers a suggestion menu and a custom block spec;
  follow those as the local pattern for extending the schema.
- The `[[` picker that inserts these nodes is ticket 07. This ticket only needs
the node to exist, render, and navigate.
</content>
