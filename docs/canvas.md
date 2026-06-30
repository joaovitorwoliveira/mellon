# Canvas editor — current state (v1)

Shipped in **Slice 9** ([roadmap.md](roadmap.md)). `.canvas` files open an
Excalidraw embed inside the main pane; edits autosave to Postgres. This doc
describes how it works today — not a build plan.

## Stack

- **Editor:** `@excalidraw/excalidraw` 0.18.1, lazy-loaded (`React.lazy` +
  `Suspense` in `CanvasEditorPane`) so the ~600 kB chunk stays off md/txt routes.
- **Backend:** `PATCH /files/:id/content` plus `POST /files/:id/assets/*` for
  presigned canvas image uploads (Slice 13).
- **Contract:** `CanvasContent` in `@mellon/shared`
  (`packages/shared/src/files/types.ts`).

## Data shape

Each `.canvas` file stores one JSON object in `File.content` (Postgres JSONB):

```json
{
  "elements": [ /* shapes, text, arrows, image refs */ ],
  "appState": { /* zoom, scroll, colors, viewport… */ },
  "files": {
    "<excalidrawFileId>": {
      "id": "<excalidrawFileId>",
      "mimeType": "image/png",
      "key": "workspaces/<workspaceId>/files/<fileId>/<excalidrawFileId>-<uuid>.png"
    }
  }
}
```

Fresh files get `{ elements: [], appState: {}, files: {} }` from
`defaultContentFor('CANVAS')` on the backend.

### Images (object storage)

Pasted or inserted images upload to MinIO (S3-compatible) via presigned `PUT`.
Postgres stores only `{ id, mimeType, key }` refs in `files` — no base64 in
JSONB. On load, the API enriches each ref with a presigned `GET` URL; the
frontend fetches bytes and hydrates Excalidraw `dataURL`s in memory before
mount. New images upload immediately (independent of the 500 ms content
autosave); the debounced `PATCH` only includes refs whose upload has confirmed.

Limits: 10 MB per asset; `png`, `jpg`, `jpeg`, `webp`, `gif`, `svg`.

## Frontend layout

```
EditorsPane
  └── CanvasEditorPane          # hydrate assets, autosave + upload hooks, Suspense
        ├── EditorHeader        # breadcrumb, save status (Saving… / Unsaved)
        └── CanvasEditor        # lazy default export (memo'd)
```

| File | Role |
| ---- | ---- |
| `features/editors/canvas/components/CanvasEditorPane.tsx` | Hydrate assets on open, wires autosave + upload hooks |
| `features/editors/canvas/components/CanvasEditor.tsx` | `<Excalidraw />` wrapper; stable `onChange` via ref |
| `features/editors/canvas/hooks/use-autosave-canvas.ts` | Debounced content save (500 ms) |
| `features/editors/canvas/hooks/use-canvas-asset-uploads.ts` | Immediate presign → PUT → confirm per new image |
| `features/editors/canvas/api/assets.api.ts` | Asset presign/confirm; direct `fetch` to signed URL |
| `features/editors/canvas/utils/canvas-content.ts` | Parse, hydrate, payload, `cleanAppState`, dirty key |
| `features/editors/canvas/utils/canvas-excalidraw-config.ts` | `UIOptions` + Mellon default colors |
| `features/editors/canvas/styles/canvas-excalidraw.css` | Hide menu / library via CSS |

Entry: `FilesPane` branches on `file.type === 'canvas'` and mounts
`CanvasEditorPane` with `fileData.content` from `useFile`.

## Autosave & asset uploads

1. Excalidraw calls `onChange(elements, appState, files)` on every internal tick.
2. **Dirty key** = `JSON.stringify({ elements, files })` where `files` is the set
   of confirmed `{ id, mimeType, key }` refs — pan, zoom, and selection alone do
   **not** trigger a save.
3. New images in Excalidraw's `files` upload immediately (presign → PUT →
   confirm), independent of the content debounce. The debounced `PATCH` only
   includes refs whose upload has confirmed.
4. When the dirty key changes, build
   `{ elements, appState: cleanAppState(appState), files }` and debounce
   `useUpdateFileContent()` (same mutation as txt/md). On success, only
   `updatedAt` is merged into the query cache — the editor keeps owning content.
5. Header shows `Unsaved` → `Saving…` → idle.

`cleanAppState` strips non-serializable fields (`collaborators`, `fileHandle`,
`followedBy`) then `JSON.stringify`s the rest.

## Editor lifecycle (uncontrolled)

Excalidraw is **uncontrolled**: `initialData` is built once per mount via
`useRef(canvasInitialData(content, theme, hydratedFiles))`. `CanvasEditor` is
keyed by `fileId` so switching files remounts with fresh data. Images are
hydrated from presigned URLs once on open; server content is never pushed back
into the editor on autosave (would reset the canvas).

`canvasInitialData` merges Mellon defaults under saved `appState`:

- `viewBackgroundColor` ← `--bg-base`
- `currentItemStrokeColor` ← `--accent`
- `showWelcomeScreen: false`
- `theme` ← `useAppPrefs`

Saved values (e.g. a user-changed background) win over defaults.

## Excalidraw UI (v1 profile)

**Visible:** center toolbar (shapes, text, arrows, image, eraser…), zoom +
undo/redo (bottom-left), Help `?` (bottom-right).

**Hidden** — `UIOptions.canvasActions` disables Open, Save, Export, Save as
image, theme toggle, clear canvas; `aiEnabled={false}`.

**Hidden** — CSS in `canvas-excalidraw.css` (scoped to `.mellon-canvas-editor`):

- `.main-menu-trigger` — hamburger menu (had Help / Reset canvas)
- `.layer-ui__wrapper__top-right` — Library button

Theme follows `useAppPrefs((s) => s.theme)`; Excalidraw's own theme toggle is
off. Fonts load from the bundle (`EXCALIDRAW_ASSET_PATH = '/'`), not CDN.

## Not in v1 (future polish)

- Export PNG/SVG from Mellon
- Custom color palette in the picker (only default stroke/bg from tokens today)
- Shape libraries sidebar (deliberately hidden)
- md → canvas cross-links
- Real-time collaboration
