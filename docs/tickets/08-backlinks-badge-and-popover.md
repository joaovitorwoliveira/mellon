# 08 — Backlinks badge and popover

**Blocked by:** [03 — `FileLink` index and backlinks endpoint](03-filelink-index-and-backlinks-endpoint.md)

Source spec: [../docs/specs/wiki-links-and-backlinks.md](../docs/specs/wiki-links-and-backlinks.md)
(sections "API contract" and the backlinks user stories).

## What to build

Every open file shows how many documents reference it, and opening that badge
lists them and lets the reader navigate to any of them.

This is what makes the relationship visible from both sides: from an ADR you can
see which design docs depend on it, and judge the blast radius before editing.

## Where it lives

In the **editor header**, which is shared by every editor pane. That single
placement covers markdown, `.note` and canvas at once, and works in every
markdown view mode including source.

Two alternatives were rejected:

- A section at the bottom of the document (the Obsidian convention) cannot work
  for canvas, which is full-bleed, and would be invisible in markdown source
  mode. You would end up building the header version too — two places showing
  the same thing.
- A right-side dockable panel would claim space reserved for the assistant panel
  in Slice 36, forcing a tabbed rework two slices later.

## Data

Fetch from the backlinks endpoint under its **own query key**, alongside the
open file. The badge shows the list length.

Do not fold this into the file query. That query's stale time is tied to
presigned URL expiry (roughly fifty minutes) and cannot be lowered without
refetching file content unnecessarily — backlinks would sit stale for the better
part of an hour.

Do not fetch lazily on popover open either. The badge would have no count, which
removes the reason for having a badge.

## Live updates

Reuse the existing realtime content-updated event: when it arrives, invalidate
the backlinks query for the currently open file. This is deliberately coarse —
any content save by anyone invalidates it — but the query is small and scoped to
one file, which is cheaper than inventing a dedicated link-changed event.

## Acceptance criteria

### Badge

- [ ] The editor header shows a backlinks badge with the count for the open file.
- [ ] The badge appears for markdown, `.note` and canvas files.
- [ ] The badge appears in every markdown view mode — source, split and preview.
- [ ] A file with zero backlinks presents an unambiguous state, so the reader can
      trust the absence rather than suspect a bug.
- [ ] The badge does not shift or jitter the header layout while loading.

### Popover

- [ ] Opening the badge lists the referencing files.
- [ ] Each entry shows the file's name, type and folder.
- [ ] Clicking an entry opens that file and expands the tree to reveal it.
- [ ] The popover closes on Escape and on outside click.
- [ ] The popover is keyboard navigable and traps focus, matching the existing
      popovers in the app.
- [ ] An empty list shows an empty state, not a blank panel.

### Live updates

- [ ] When a teammate adds a link to the file you have open, your badge count
      updates without a manual refresh.
- [ ] When a teammate removes such a link, the count updates.
- [ ] Deleting a referencing file removes it from the list.

### Roles

- [ ] Guests can see the badge and open the popover.

### Presentation

- [ ] Uses existing design primitives — do not build a new popover component.
- [ ] Correct in light and dark theme.

### i18n

- [ ] All copy — badge label or tooltip, empty state, entry metadata — exists in
      both `en` and `pt-BR`, with plural forms handled correctly in both.

## Notes for the implementer

- The header already renders file metadata and the file menu; that is where this
  belongs, not a new bar.
- Do not add backlinks to the file DTO. The separate query key is the decision.
</content>
