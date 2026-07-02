# Slice 20 — Block doc editor (`.note`)

Plan for the Notion-style block document file type. Decisions below were made
in a planning spike (2026-07-02); the roadmap exit criteria stay the source of
truth for scope.

## Decisions

| Decision                    | Choice                                                                                                                                                                    | Rationale                                                                                                                                                                                                                                                                                                                                                                    |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Editor library              | **BlockNote** (`@blocknote/core` + `@blocknote/react` + `@blocknote/mantine`, MPL-2.0)                                                                                    | Built on Tiptap/ProseMirror; ships the Notion experience out of the box: slash menu, block drag handles, checklists, toggle blocks, headings, code blocks, tables, image block. Native document format is typed JSON — exactly what the roadmap asks for. Do **not** use `@blocknote/xl-*` packages (GPL-3.0). Verified 2026-07: latest is 0.51.x; toggle blocks since 0.32. |
| `FileType` name / extension | **`NOTE` / `.note`**                                                                                                                                                      | Short, no collision with real formats (`.doc` reads as Word), product-owned name like `canvas`.                                                                                                                                                                                                                                                                              |
| Persistence format          | **Versioned envelope** `{ schemaVersion: 1, blocks: Block[] }` in `File.content` (JSONB)                                                                                  | BlockNote's block format can change across versions; explicit `schemaVersion` makes future migration a check instead of a heuristic.                                                                                                                                                                                                                                         |
| Block set (v1)              | All BlockNote core text blocks (H1–H6, paragraph, bullet/numbered/check list, toggle, quote, code, table) **plus image with upload**. Video/generic-file blocks disabled. | Image reuses the existing presigned-upload asset pipeline built for canvas.                                                                                                                                                                                                                                                                                                  |
| Realtime / conflict         | **Same passive model as md/txt/canvas**: autosave with `contentVersion`, remote apply when editor is clean, 409 conflict banner.                                          | Zero new architecture; consistent with Slice 14. BlockNote+Yjs live co-editing stays deferred — it would introduce a second sync model and a CRDT persistence format.                                                                                                                                                                                                        |
| Import/export (v1)          | **Round-trip JSON**: folder ZIP export writes `.note` files (envelope JSON); DnD import accepts `.note` back.                                                             | Lossless and cheap; keeps folder export complete. `.md` conversion (`blocksToMarkdownLossy` / `tryParseMarkdownToBlocks`) deferred, as the roadmap already suggests.                                                                                                                                                                                                         |

## Content schema

```ts
// packages/shared/src/files/types.ts
type NoteContent = {
  schemaVersion: 1;
  blocks: JsonValue[]; // BlockNote Block[] — opaque to the backend
  assets: Record<string, NoteAssetRef>; // assetId -> { id, mimeType, key }
};
```

- `blocks` is opaque to the backend (same stance as canvas `elements`).
- Image blocks store an `assetId` reference in their props (not a URL); `assets`
  maps ids to storage keys, mirroring canvas `files`. On read the backend
  hydrates presigned GET URLs; on write it diffs refs for orphan cleanup.
- Default content: `{ schemaVersion: 1, blocks: [], assets: {} }`.

## Phase 1 — Core type + editor (no images)

### Shared (`packages/shared`)

- `files/constants.ts`: add `'NOTE'` to `FILE_TYPES`, `'.note'` to
  `ALLOWED_FILE_EXTENSIONS`, update `FILE_NAME_HINT`.
- `files/file-name.ts`: extend `EXTENSION_TO_TYPE`, `TYPE_TO_EXTENSION`,
  `defaultFileNameForKind` (`'note'` kind).
- `files/types.ts`: `NoteContent`, `NoteAssetRef` types.

### Backend

- Prisma: add `NOTE` to `enum FileType` + migration.
- `files/core/helpers/default-content.helper.ts`: `NOTE` case.
- `workspaces/core/starter-kit`: add one demo `.note` to the starter tree and
  refresh the dev seed (a note showcasing headings, checklist, toggle, code).
- e2e specs: `NOTE` create/read/update-content coverage alongside existing types.

### Frontend

- New feature dir `features/editors/note/` following the canvas pattern:
  - `utils/note-content.ts` — `noteContentFromJson` (tolerant parse +
    `schemaVersion` check), `noteContentPayload`, dirty/snapshot keys.
  - `components/NoteEditorPane.tsx` + `NoteEditor.tsx` — **lazy-loaded** chunk
    (like Excalidraw); wire `useCreateBlockNote` to the shared
    `use-autosave-content` debounce, remote apply only when clean, 409 banner.
  - Guest role: `editable={false}`.
- `EditorsPane.tsx`: route `NOTE` to the new pane.
- Explorer: `build-tree.ts` icon/kind for `NOTE`; create-file flow offers
  "Note" (tree context menu + command palette entry if the other types have one).
- Theming: map BlockNote CSS variables to Mellon theme tokens in a
  `note-blocknote.css` (like `canvas-excalidraw.css`); sync light/dark with the
  existing theme preference.
- Slash menu: restrict suggestion items to the enabled block set; disable
  video/file (and image until Phase 2).

### Import/export

- `explorer/utils/export-files.ts` + `use-export.ts`: serialize `NOTE` content
  envelope as pretty-printed JSON with `.note` extension in single-file and ZIP
  export.
- `explorer/utils/import-files.ts` + `use-import-files.ts`: accept `.note`,
  validate envelope shape (`schemaVersion === 1`, `blocks` is array), reject
  loudly otherwise.

## Phase 2 — Image block via asset pipeline

- Generalize the canvas asset endpoints: `PresignAssetUploadDto` /
  `ConfirmAssetUploadDto` field `excalidrawFileId` becomes `assetId`
  (shared types + backend + canvas call sites updated together; no dual-field
  compatibility needed — internal API).
- `update-file-content.use-case.ts`: extend the type-gated ref handling —
  extract note asset refs, orphan-delete removed keys (reuse
  `canvas-storage.helper.ts` logic, generalized to a per-type ref extractor).
- `get-file.use-case.ts`: hydrate presigned GET URLs for note assets on read.
- Frontend: BlockNote `uploadFile` hook → presign/PUT/confirm flow (reuse
  `assets.api.ts`, moved to a shared editors location); resolve `assetId` →
  hydrated URL when loading; block paste/drop of images larger than the
  existing canvas byte limit with a clear error.

## Verification

- Backend: e2e specs for `NOTE` CRUD + content update + conflict (409) +
  asset presign/confirm/orphan-cleanup.
- Frontend: unit tests for `note-content.ts` (tolerant parse, envelope
  validation) and import validation; manual pass for slash menu, toggles,
  checklists, autosave status, conflict banner, guest read-only, dark/light.
- Bundle: confirm the note editor chunk is lazy (no BlockNote in the main
  bundle), same check as canvas.

## Risks / spike checks (first PR)

- Pin BlockNote version; smoke-test theming hooks and `editable` behavior
  against our React 19 + Tailwind v4 setup before building on top.
- Confirm remote-apply (replacing blocks wholesale when clean) doesn't reset
  cursor/selection unacceptably; if it does, gate apply on editor blur like the
  text editors do.
- Check Mantine style isolation (`@blocknote/mantine` ships scoped styles) —
  if it leaks or fights Tailwind v4, fall back to `@blocknote/shadcn`-free
  headless usage with our own minimal UI, and re-scope.

## Exit (from roadmap)

Users can create, edit, and reopen `.note` block docs in the tree alongside
`.md`, `.txt`, and `.canvas`; keyboard-first authoring via slash commands;
autosave, workspace scoping, guest read-only, and export/import round-trip
match existing file types.
