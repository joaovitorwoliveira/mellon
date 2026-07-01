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

Since **Slice 14**, canvas also participates in passive realtime sync and
optimistic locking (see [architecture.md](architecture.md) and
[roadmap.md](roadmap.md)) — remote changes from
other workspace members are applied via `updateScene()` when the local editor
isn't dirty, and saving over a stale version returns `409` with a
reload-or-keep-mine conflict banner instead of silently overwriting.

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
  └── CanvasEditorPane          # hydrate assets, autosave + upload hooks, remote sync, Suspense
        ├── EditorHeader        # breadcrumb, save status (Saving… / Unsaved / conflict)
        ├── PresenceBanner      # "X is also viewing this file" (common/components)
        ├── ConflictBanner      # 409 → reload / keep-mine (common/components)
        └── CanvasEditor        # lazy default export (memo'd)
```

| File | Role |
| ---- | ---- |
| `features/editors/canvas/components/CanvasEditorPane.tsx` | Hydrate assets on open, wires autosave + upload hooks, tracks `remoteContent`, wires presence + conflict banners |
| `features/editors/canvas/components/CanvasEditor.tsx` | `<Excalidraw />` wrapper; stable `onChange` via ref; `updateScene()` on remote content when not dirty |
| `features/editors/canvas/hooks/use-autosave-canvas.ts` | Debounced content save (500 ms); tracks `contentVersion`, exposes `conflict` + `resolveConflict` |
| `features/editors/canvas/hooks/use-canvas-asset-uploads.ts` | Immediate presign → PUT → confirm per new image |
| `features/editors/canvas/api/assets.api.ts` | Asset presign/confirm; direct `fetch` to signed URL |
| `features/editors/canvas/utils/canvas-content.ts` | Parse, hydrate, payload, `cleanAppState`, dirty key |
| `features/editors/canvas/utils/canvas-excalidraw-config.ts` | `UIOptions` + Mellon default colors |
| `features/editors/canvas/styles/canvas-excalidraw.css` | Hide menu / library via CSS |
| `features/realtime/hooks/use-file-presence.ts` | `useFilePresence` (viewers) + `useFilePresenceEmitter` (emits `file:enter`/`file:leave`) |
| `common/utils/dirty-registry.ts` | Lets the realtime bridge skip applying a remote update while this file's editor is dirty |

Entry: `EditorsPane` branches on `file.type === 'canvas'` and mounts
`CanvasEditorPane` with `fileData.content`/`fileData.contentVersion` from `useFile`.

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
   `useUpdateFileContent()` (same mutation as txt/md) with the current
   `contentVersion` as `expectedContentVersion`. On success, `content`,
   `updatedAt`, and `contentVersion` are all merged into the query cache. A
   `409` (someone else saved a newer version first) surfaces as `conflict` on
   the hook instead of an error toast — `ConflictBanner` lets the user reload
   the remote version or force-save their own over it.
5. Header shows `Unsaved` → `Saving…` → idle (or the conflict banner in place
   of a normal save state).

`cleanAppState` strips non-serializable fields (`collaborators`, `fileHandle`,
`followedBy`) then `JSON.stringify`s the rest.

## Editor lifecycle (uncontrolled, with remote patch-through)

Excalidraw is still **uncontrolled** for local edits: `initialData` is built
once per mount via `useRef(canvasInitialData(content, theme, hydratedFiles))`,
and `CanvasEditor` is keyed by `fileId` so switching files remounts with fresh
data. Local typing/drawing never fights a controlled prop.

Since Slice 14, `CanvasEditorPane` tracks a separate `remoteContent` state
that follows the `content` prop **only while the local editor isn't dirty**
(`autosave.isDirty` from `useAutosaveCanvas`, backed by `dirtyRegistry` so the
realtime bridge can check the same flag). When `remoteContent` changes,
`CanvasEditor` calls `excalidrawAPI.updateScene({ elements, appState })` and
re-hydrates any new image refs — this is how another member's save (or this
tab's own `409` "reload" resolution) reaches an already-mounted canvas
without a remount. While the editor **is** dirty, remote updates are held
back entirely; the user only finds out about the divergence if their own next
save comes back as a `409`.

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
- Live co-editing (shared cursors, character/element-level simultaneous
  editing) — Slice 14 shipped passive sync + locking (see above), not
  Excalidraw's native collab; deferred as a future spike
