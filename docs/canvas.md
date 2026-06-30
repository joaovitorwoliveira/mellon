# Canvas editor — current state (v1)

Shipped in **Slice 9** ([roadmap.md](roadmap.md)). `.canvas` files open an
Excalidraw embed inside the main pane; edits autosave to Postgres. This doc
describes how it works today — not a build plan.

## Stack

- **Editor:** `@excalidraw/excalidraw` 0.18.1, lazy-loaded (`React.lazy` +
  `Suspense` in `CanvasEditorPane`) so the ~600 kB chunk stays off md/txt routes.
- **Backend:** unchanged from Slice 4 — generic `PATCH /files/:id/content`.
- **Contract:** `CanvasContent` in `@mellon/shared`
  (`packages/shared/src/files/types.ts`).

## Data shape

Each `.canvas` file stores one JSON object in `File.content` (Postgres JSONB):

```json
{
  "elements": [ /* shapes, text, arrows, image refs */ ],
  "appState": { /* zoom, scroll, colors, viewport… */ },
  "files": {
    "<id>": {
      "mimeType": "image/png",
      "id": "<id>",
      "dataURL": "data:image/png;base64,..."
    }
  }
}
```

Fresh files get `{ elements: [], appState: {}, files: {} }` from
`defaultContentFor('CANVAS')` on the backend.

### Images (no S3 yet)

Pasted or inserted images are **base64 data URLs inside `files`**, saved as part
of the same JSON row. There is no object storage bucket in v1. Fine for personal
use; large images inflate the JSONB row (~33% overhead vs raw bytes). A future
slice could upload to S3/MinIO and store URLs instead.

## Frontend layout

```
FilesPane
  └── CanvasEditorPane          # header + autosave hook + Suspense
        ├── EditorHeader        # breadcrumb, save status (Saving… / Unsaved)
        └── CanvasEditor        # lazy default export
```

| File | Role |
| ---- | ---- |
| `features/files/components/CanvasEditorPane.tsx` | Owns `useAutosaveCanvas`, renders header + lazy editor |
| `features/files/canvas/CanvasEditor.tsx` | `<Excalidraw />` wrapper |
| `features/files/hooks/use-autosave-canvas.ts` | Debounced save (500 ms) |
| `features/files/utils/canvas-content.ts` | Parse, payload, `cleanAppState`, dirty key |
| `features/files/utils/canvas-excalidraw-config.ts` | `UIOptions` + Mellon default colors |
| `features/files/canvas/canvas-excalidraw.css` | Hide menu / library via CSS |

Entry: `FilesPane` branches on `file.type === 'canvas'` and mounts
`CanvasEditorPane` with `fileData.content` from `useFile`.

## Autosave

1. Excalidraw calls `onChange(elements, appState, files)` on every internal tick.
2. **Dirty key** = `JSON.stringify({ elements, files })` only — pan, zoom, and
   selection alone do **not** trigger a save.
3. When the dirty key changes, build
   `{ elements, appState: cleanAppState(appState), files }` and debounce
   `useUpdateFileContent()` (same mutation as txt/md).
4. Header shows `Unsaved` → `Saving…` → idle.

`cleanAppState` strips non-serializable fields (`collaborators`, `fileHandle`,
`followedBy`) then `JSON.stringify`s the rest.

## Editor lifecycle (uncontrolled)

Excalidraw is **uncontrolled**: `initialData` is built once per mount via
`useRef(canvasInitialData(content, theme))`. `CanvasEditor` is keyed by
`fileId` so switching files remounts with fresh data. Server content is never
pushed back into the editor on re-render (would reset the canvas).

`canvasInitialData` merges Mellon defaults under saved `appState`:

- `viewBackgroundColor` ← `--bg-base`
- `currentItemStrokeColor` ← `--accent`
- `showWelcomeScreen: false`
- `theme` ← workspace store

Saved values (e.g. a user-changed background) win over defaults.

## Excalidraw UI (v1 profile)

**Visible:** center toolbar (shapes, text, arrows, image, eraser…), zoom +
undo/redo (bottom-left), Help `?` (bottom-right).

**Hidden** — `UIOptions.canvasActions` disables Open, Save, Export, Save as
image, theme toggle, clear canvas; `aiEnabled={false}`.

**Hidden** — CSS in `canvas-excalidraw.css` (scoped to `.mellon-canvas-editor`):

- `.main-menu-trigger` — hamburger menu (had Help / Reset canvas)
- `.layer-ui__wrapper__top-right` — Library button

Theme follows `useWorkspace((s) => s.theme)`; Excalidraw's own theme toggle is
off. Fonts load from the bundle (`EXCALIDRAW_ASSET_PATH = '/'`), not CDN.

## Not in v1 (future polish)

- Export PNG/SVG from Mellon
- S3/MinIO for image assets
- Custom color palette in the picker (only default stroke/bg from tokens today)
- Shape libraries sidebar (deliberately hidden)
- md → canvas cross-links (Slice 10)
- Backend validation / size limits on canvas JSON
- Real-time collaboration
