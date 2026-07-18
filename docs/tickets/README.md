# Tickets: Wiki-links & backlinks (Slice 35)

Ten tickets building wiki-links, backlinks, and the removal of the `TEXT` file
type. Source spec: [../docs/specs/wiki-links-and-backlinks.md](../docs/specs/wiki-links-and-backlinks.md).

Every ticket is written to be picked up by a fresh agent with no memory of the
planning conversation. Read the spec first — it carries the reasoning behind
every decision these tickets encode.

## How to work these

Work the **frontier**: any ticket whose blockers are all done. Clear context
between tickets. Do not start a ticket whose blockers are open — the acceptance
criteria will not be reachable.

## Dependency graph

```
01 remove-text-file-type
 └─ 02 shared-link-codec
     ├─ 03 filelink-index-and-backlinks-endpoint
     │   ├─ 08 backlinks-badge-and-popover
     │   └─ 09 duplicate-folder-link-remapping   (also needs 02)
     ├─ 04 markdown-link-rendering-and-navigation
     │   └─ 06 markdown-wiki-link-picker
     ├─ 05 note-link-node-and-navigation
     │   └─ 07 note-wiki-link-picker
     └─ 10 folder-export-link-rewriting
```

## Order

| #   | Ticket                                                                                 | Blocked by |
| --- | -------------------------------------------------------------------------------------- | ---------- |
| 01  | [Remove the `TEXT` file type](01-remove-text-file-type.md)                             | none       |
| 02  | [Shared link codec](02-shared-link-codec.md)                                           | 01         |
| 03  | [`FileLink` index and backlinks endpoint](03-filelink-index-and-backlinks-endpoint.md) | 02         |
| 04  | [Markdown link rendering and navigation](04-markdown-link-rendering-and-navigation.md) | 02         |
| 05  | [`.note` link node and navigation](05-note-link-node-and-navigation.md)                | 02         |
| 06  | [Markdown `[[` picker](06-markdown-wiki-link-picker.md)                                | 04         |
| 07  | [`.note` `[[` picker](07-note-wiki-link-picker.md)                                     | 05         |
| 08  | [Backlinks badge and popover](08-backlinks-badge-and-popover.md)                       | 03         |
| 09  | [Duplicate-folder link remapping](09-duplicate-folder-link-remapping.md)               | 02, 03     |
| 10  | [Folder export link rewriting](10-folder-export-link-rewriting.md)                     | 02         |

Parallel opportunities: after 02 lands, tickets 03, 04, 05 and 10 are all open
at once. After 04 and 05, tickets 06 and 07 are independent.

## Conventions every ticket inherits

- Backend module layout and testing: [../apps/backend/CONVENTIONS.md](../apps/backend/CONVENTIONS.md)
- Frontend feature layout and UI copy: [../apps/frontend/CONVENTIONS.md](../apps/frontend/CONVENTIONS.md)
- Design primitives: [../docs/DESIGN.md](../docs/DESIGN.md)
- **No comments in code.** Names, types and tests are the documentation.
- No `any`, no magic values, early returns, errors fail loud.
- All user-facing copy goes through the typed i18n catalog in both `en` and
  `pt-BR`. No hardcoded strings.
