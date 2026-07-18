# 09 — Duplicate-folder link remapping

**Blocked by:** [02 — Shared link codec](02-shared-link-codec.md), [03 — `FileLink` index and backlinks endpoint](03-filelink-index-and-backlinks-endpoint.md)

Source spec: [../docs/specs/wiki-links-and-backlinks.md](../docs/specs/wiki-links-and-backlinks.md)
(section "Shared link codec", caller 1).

## What to build

Duplicating a folder produces a **self-contained copy**. Documents inside the
copy that linked to each other now link to the copies, not to the originals.

The user-facing point: duplicating a project folder to use as a template should
give you a new project, not a set of documents still wired into the old one.

## The rule

- Links whose target is **inside the duplicated subtree** are remapped to the
  corresponding new file.
- Links whose target is **outside the subtree** are left alone. Those are real
  external references and severing them would be wrong.

The duplicate-folder use case already builds a mapping from original ids to new
ids in order to recreate the subtree structure. Reuse that mapping — do not
build a second one.

## Ordering

Rewriting depends on knowing every new id, so the operation is necessarily two
phases: create all files in the subtree, then rewrite their content with the
completed map. The link index for the copies must reflect the **rewritten**
content, not the content as first copied.

Blocked by ticket 03 for exactly this reason: the index must end up consistent
with what was actually written.

## Acceptance criteria

### Behavior

- [ ] Duplicating a folder whose documents link to each other produces copies
      that link to the copies.
- [ ] Links pointing outside the duplicated folder still point outside,
      unchanged.
- [ ] Links to files that were deleted before duplication remain broken in the
      copy — they are not silently repaired or removed.
- [ ] Remapping works for both markdown and `.note` content.
- [ ] Display text is preserved through remapping.
- [ ] Nested subfolders inside the duplicated folder are handled — a link from a
      document at one depth to a document at another depth remaps correctly.
- [ ] Duplicating a folder with no links behaves exactly as it does today.

### Index consistency

- [ ] After duplication, the link index for the copied files reflects the
      rewritten targets.
- [ ] The index contains no rows pointing from a copy to an original for
      in-subtree links.
- [ ] The originals' backlinks do not gain entries from the copy's internal
      links.

### Tests

- [ ] An e2e test duplicates a folder containing cross-referencing documents and
      asserts both the rewritten content and the resulting index rows.
- [ ] A test covers the outside-the-subtree link being left intact — this is the
      case most likely to regress.

## Notes for the implementer

- Use `rewriteFileLinks` from the shared codec. If its map parameter does not fit
  this caller cleanly, change the codec and its tests — that is the right place
  for the change, and ticket 10 is the second caller that has to fit the same
  shape.
- Do not special-case markdown versus `.note` here. The codec handles the
difference; this use case should not know about it.
</content>
