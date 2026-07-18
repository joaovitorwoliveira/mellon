# 02 — Shared link codec

**Blocked by:** [01 — Remove the `TEXT` file type](01-remove-text-file-type.md)

Source spec: [../docs/specs/wiki-links-and-backlinks.md](../docs/specs/wiki-links-and-backlinks.md)
(sections "Link format" and "Shared link codec").

## What to build

The single source of truth for how a Mellon file reference is written, found,
and rewritten inside file content. Nothing user-visible ships in this ticket —
it is the foundation five later tickets build on, and it is deliberately the
only non-vertical ticket in this set.

The reason it is separate: the markdown link pattern is needed in four different
places (index extraction, content rewriting, click hit-testing, and insertion).
If each call site re-types it, the four diverge silently and the bugs are
invisible. It is defined once here and imported everywhere.

## The link format

A Mellon file reference is a **standard markdown link with a custom scheme**:

```
[Display Name](mellon://file/<uuid>)
```

Markdown is stored exactly like that. `.note` files store a structured inline
node instead (built in ticket 05), whose shape this codec must also understand:
an inline content node carrying `fileId` and `text` props.

The two representations are intentionally different in kind — markdown is
serialized text, `.note` is a structured node. This codec is where they are
normalized into one thing.

## The public surface

Two pure functions in the shared package, siblings of the existing
search-text computation, which is the exact prior art for shape and placement:

- `extractFileLinks(type, content)` → the list of target file ids referenced by
  that content
- `rewriteFileLinks(type, content, map)` → the same content with every mapped id
  replaced according to the map

`rewriteFileLinks` is deliberately generic over what ids map to, because it has
two very different callers: duplicate-folder maps old ids to new ids (ticket
09), and folder export maps ids to relative file paths (ticket 10). Design the
map parameter so both fit without a second function.

## Acceptance criteria

### Behavior

- [ ] The markdown link pattern is defined once, exported, and reusable by
      callers that need to match links in raw text.
- [ ] `extractFileLinks` returns target ids from markdown content.
- [ ] `extractFileLinks` returns target ids from `.note` content, walking nested
      inline content.
- [ ] `extractFileLinks` returns an empty result for canvas content — canvas is
      never a link source.
- [ ] Duplicate references to the same target collapse to a single id.
- [ ] Ordinary markdown links and external URLs are ignored.
- [ ] Malformed targets — a `mellon://file/` with no id, a non-uuid id, a
      truncated scheme — are ignored rather than producing garbage ids.
- [ ] `rewriteFileLinks` replaces only ids present in the map and leaves unmapped
      ids untouched.
- [ ] `rewriteFileLinks` on content with no links returns content equivalent to
      the input.
- [ ] `rewriteFileLinks` preserves the display text of every link it rewrites.
- [ ] Neither function mutates the content it is given.

### Tests

- [ ] Both functions are tested as pure data transformations — no database, no
      DOM, no Nest application.
- [ ] Tests assert external behavior only. They must survive replacing the
      markdown regex with a parser, or changing the `.note` node's internal
      shape, without being rewritten.
- [ ] Every acceptance criterion above has a corresponding test case.
- [ ] Tests follow the existing colocated `.test.ts` pattern used by the other
      pure file helpers in the shared package.

## Notes for the implementer

- This is the highest-leverage seam in the whole feature. If it is correct,
  very little downstream can be silently wrong. Spend the time here.
- Resist adding convenience wrappers or a "parse one link" helper until a caller
  actually needs one — later tickets will tell you what is missing.
- Do not add workspace validation here. This codec sees content, not the
database. Validating that a target id belongs to the same workspace happens in
ticket 03, where the database is available.
</content>
