# 01 — Remove the `TEXT` file type

**Blocked by:** None — can start immediately.

Source spec: [../docs/specs/wiki-links-and-backlinks.md](../docs/specs/wiki-links-and-backlinks.md)
(section "Removing the `TEXT` type").

## What to build

Mellon has two plain-text-ish file types where one is enough. `.md` becomes the
single simple text type. A user can no longer create a `.txt` file, existing
`.txt` files become `.md` files with their content intact, and importing a
`.txt` file produces a `.md` file.

From the user's perspective: the "new .txt" option disappears from the tree and
the command palette, and any `.txt` files they already had are now `.md` files
under the same name with the same content, opening in the markdown editor.

This is a prefactor for the wiki-links work — every later ticket then deals with
three file types instead of four. It is also the only ticket in this set that
touches existing production data.

## Why it is one ticket and not several

Every attempted split produces a broken intermediate state: removing the editor
while `TEXT` rows still exist leaves users with files that have no editor, and
removing the enum value before the code that references it does not compile.
The blast radius is roughly twenty files, not thousands, so expand–contract
costs more than it buys. Land it green in one pass.

## Key context

- The file type is **inferred from the name extension and validated against the
  stored type**. A row cannot keep a `.txt` name with type `MARKDOWN` — any
  later rename would be rejected. This is why the migration must rename files,
  not just retype them.
- Content shapes differ: `TEXT` stores `{ text: string }`, `MARKDOWN` stores
  `{ markdown: string }`.
- Sibling file names are not unique in the database, but the application rejects
  duplicates with a 409 (added in Slice 28). A workspace containing `notas.txt`
  and `notas.md` in the same folder would, after a naive migration, hold two
  `notas.md` siblings — a state the API itself would refuse to modify.

## Acceptance criteria

### Data migration

- [ ] A Prisma migration converts every `TEXT` file to `MARKDOWN`, rewriting
      content from `{ text }` to `{ markdown }` preserving the string verbatim.
- [ ] The migration renames each converted file from `*.txt` to `*.md`.
- [ ] When the renamed file would collide with an existing sibling name, the
      migration disambiguates it using the existing collision-resolution helper
      (the same one the import flow uses) rather than creating a duplicate.
- [ ] The migration logs every file it renamed for collision reasons, so the
      rename is traceable after the fact.
- [ ] The migration is **idempotent** — running it twice leaves the same result
      and does not error.
- [ ] `searchText` is recomputed for every converted file so full-text search
      keeps working on migrated content.
- [ ] The `TEXT` value is removed from the `FileType` enum only after all rows
      have been converted.

### Backend

- [ ] The `TEXT` branch is gone from search-text computation and from
      default-content resolution.
- [ ] `.txt` is removed from the extension-to-type map and from the file-name
      validation hint message, in every locale.
- [ ] Creating a file named `*.txt` through the API is rejected with the same
      validation error as any other unsupported extension.

### Frontend

- [ ] The text editor and its pane are deleted, along with its content codec.
- [ ] The `txt` case is removed from tree-kind mapping, node building, and the
      `FileKind` type, with no remaining dead branches.
- [ ] The "new .txt" entry is removed from the tree create menu and the command
      palette.
- [ ] The `TEXT` branch is removed from the export flow.
- [ ] i18n keys that existed only for the text file type are removed from both
      `en` and `pt-BR`.

### Import

- [ ] Importing a `.txt` file (drag-and-drop into the tree, single file or
      inside an OS folder) creates a `.md` file whose content is the file's text.
- [ ] The imported file's name has its `.txt` extension replaced with `.md`.
- [ ] Name collisions on import continue to resolve as they do today.

### Seeds and starter kit

- [ ] The dev seed and the workspace starter kit contain no `TEXT` files.

### Tests

- [ ] Existing tests that assert `TEXT` behavior are removed or converted,
      not left skipped.
- [ ] A test covers the import path producing `MARKDOWN` from a `.txt` input.
- [ ] The full backend unit suite, the backend e2e suite, and the frontend suite
      pass.

## Verification before deploy

The migration is the only production-data change in this slice. Run it against a
copy of a production dump before deploying, and confirm: no `TEXT` rows remain,
no file name still ends in `.txt`, no folder contains duplicate sibling names
that did not already exist, and content strings are byte-identical to the
originals.
</content>
