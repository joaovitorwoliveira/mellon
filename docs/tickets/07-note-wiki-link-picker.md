# 07 — `.note` `[[` picker

**Blocked by:** [05 — `.note` link node and navigation](05-note-link-node-and-navigation.md)

Source spec: [../docs/specs/wiki-links-and-backlinks.md](../docs/specs/wiki-links-and-backlinks.md)
(section "Trigger and picker").

Runs in parallel with [06](06-markdown-wiki-link-picker.md).

## What to build

Typing `[[` in a `.note` file opens the same file picker as markdown, and
selecting a file inserts a link node.

Far cheaper than the markdown equivalent: BlockNote provides suggestion menus,
so positioning, filtering and keyboard handling come for free. The note editor
already registers one suggestion menu for the slash command menu — this adds a
second alongside it.

## The trigger

The gesture must be `[[`, matching markdown. One grammar across the product.

BlockNote's trigger accepts a **single** character, so trigger on `[` and
suppress the menu unless the preceding character is also `[`. That suppression
is the whole trick — a few lines.

## Candidates

Identical to markdown: file names filtered client-side against the cached
workspace tree (instant), plus a debounced group from document search. Share
this logic with ticket 06 rather than writing it twice — if ticket 06 has
already landed, lift its candidate resolution into shared frontend code rather
than duplicating it.

All remaining file types are valid targets, including canvas.

## Acceptance criteria

### Trigger

- [ ] Typing `[[` opens the picker.
- [ ] Typing a single `[` does not open the picker.
- [ ] Continuing to type filters the list.
- [ ] Escape dismisses the picker.
- [ ] The existing slash command menu still works exactly as before — verify it
      explicitly, since a second suggestion menu is being registered next to it.
- [ ] The picker does not open in a read-only editor — guests never see it.

### Candidates

- [ ] File-name matches appear instantly with no network request.
- [ ] A debounced second group shows content matches from document search.
- [ ] Each candidate shows its file name, type, and folder.
- [ ] All file types appear as candidates, including canvas.
- [ ] Candidate resolution is shared with the markdown picker, not duplicated.

### Insertion

- [ ] Confirming a candidate inserts a link node (ticket 05's node).
- [ ] The typed `[[` and the query text are consumed — no stray brackets remain.
- [ ] The caret lands after the inserted node, ready for continued typing.
- [ ] The inserted node renders and navigates correctly.
- [ ] Insertion triggers autosave like any other edit.

### Keyboard

- [ ] Arrow keys, Enter and Escape behave as they do in the slash menu.
- [ ] The picker is fully usable without the mouse.

### Presentation

- [ ] The picker matches the slash menu's visual treatment — it should read as
      the same product, not a bolted-on second menu.
- [ ] Correct in both light and dark theme.

### i18n

- [ ] All copy exists in both `en` and `pt-BR`.

## Notes for the implementer

- Follow the existing suggestion menu registration in the note editor as the
  local pattern.
- If sharing candidate resolution with ticket 06 requires lifting code into
common frontend space, do that — the frontend conventions prefer lifting over
cross-feature imports.
</content>
