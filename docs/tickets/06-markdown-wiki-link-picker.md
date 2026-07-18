# 06 — Markdown `[[` picker

**Blocked by:** [04 — Markdown link rendering and navigation](04-markdown-link-rendering-and-navigation.md)

Source spec: [../docs/specs/wiki-links-and-backlinks.md](../docs/specs/wiki-links-and-backlinks.md)
(section "Trigger and picker").

## What to build

Typing `[[` in a markdown file opens a file picker at the caret. Filtering
narrows it, arrow keys move through it, Enter inserts a link to the chosen file,
and Escape dismisses it.

This is the ticket that makes the feature feel like a feature. It is also **the
riskiest ticket in the set** — it is isolated for that reason. Read the risk
section before starting.

## The trigger

`[[`, both characters. A single `[` must not open the picker: ordinary markdown
links start with `[` constantly, and firing on each one would be unusable.

The `[[` is a trigger, not content. Selecting a file **replaces** the typed `[[`
and whatever was typed after it with the complete markdown link — no bracket
characters are left behind.

## Candidates

Two groups, mirroring the existing command palette exactly:

1. **File names**, filtered client-side against the workspace tree already in
   the query cache. Instant, no request, no debounce. This is the primary group —
   choosing a link target is overwhelmingly a name operation.
2. **Document contents**, from the existing file search endpoint, debounced.
   This is the secondary group, for finding a file remembered by topic rather
   than by name.

All remaining file types are valid targets, including canvas.

## The risk: caret positioning

The markdown editor is a plain textarea, which does not expose caret position in
pixels. Positioning the popup at the caret requires the mirror-div technique:
clone the textarea into a hidden element with identical styling, place a marker
at the caret offset, and measure it.

This is the fragile part of the whole slice — it breaks silently when someone
changes the editor's CSS. Contain it:

- Isolate the measurement in its own hook with its own tests.
- Read the editor font settings from the **same preferences source the editor
  surface reads**, never duplicated style values.
- Compensate for the textarea's scroll offset and the line-number gutter.

**If this proves unworkable during implementation, the fallback is a popup
anchored at a fixed position in the editor pane** — a results bar showing the
same list. Take that fallback deliberately and say so; do not improvise a third
variant.

## Acceptance criteria

### Trigger

- [ ] Typing `[[` opens the picker.
- [ ] Typing a single `[` does not open the picker.
- [ ] Continuing to type after `[[` filters the list.
- [ ] Escape dismisses the picker and leaves the typed text alone.
- [ ] Moving the caret away from the trigger dismisses the picker.
- [ ] Deleting back past the `[[` dismisses the picker.
- [ ] The picker does not open in a read-only editor — guests never see it.

### Candidates

- [ ] File-name matches appear with no perceptible delay and no network request.
- [ ] A debounced second group shows content matches from document search.
- [ ] Each candidate shows its file name, type, and folder, so two similarly
      named files can be told apart.
- [ ] All file types appear as candidates, including canvas.
- [ ] A query matching nothing shows an empty state, not a stuck spinner.

### Insertion

- [ ] Enter inserts a complete markdown link to the selected file.
- [ ] The typed `[[` and the query text are consumed — no stray brackets remain.
- [ ] The caret lands after the inserted link, ready for continued typing.
- [ ] The inserted link renders and navigates correctly (ticket 04 behavior).
- [ ] Insertion triggers autosave like any other edit.

### Keyboard

- [ ] Arrow keys move the selection; Enter confirms; Escape cancels.
- [ ] The picker is fully usable without the mouse.
- [ ] While the picker is open, its keys do not leak through to the editor or to
      global shortcuts.

### Positioning

- [ ] The popup appears at the caret in both source and split modes.
- [ ] It stays correctly placed in a scrolled document.
- [ ] It stays correctly placed at both editor font-size and monospace settings.
- [ ] It does not overflow the viewport at the bottom or right edge of the pane.

### i18n

- [ ] All copy exists in both `en` and `pt-BR`.

### Tests

- [ ] Trigger detection (caret position plus text → active query or nothing) is
      a pure function, unit-tested without a DOM, following the existing
      frontend pure-util test pattern.
- [ ] Cases covered: `[[` at start of document, mid-line, after an existing
      link, a lone `[`, `[[` with a query, and a caret moved outside the trigger.

### Not covered by automated tests

Mirror-div measurement and popup placement have no automated coverage — the
frontend has no component testing infrastructure and building it is its own
slice. **Verify manually** across: source mode and split mode, both font sizes,
monospace on and off, a scrolled document, and near the bottom edge of the pane.
State plainly in the PR that this was verified by hand.
</content>
