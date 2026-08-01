# Canvas editor — current state (v1)

Shipped in **Slice 9** ([ROADMAP.md](ROADMAP.md)). `.canvas` files open an
Excalidraw embed inside the main pane; edits autosave to Postgres. This doc
describes how it works today — not a build plan.

## Stack

- **Editor:** `@excalidraw/excalidraw` 0.18.1, lazy-loaded (`React.lazy` +
  `Suspense` in `CanvasEditorPane`) so the ~600 kB chunk stays off md/txt routes.
- **Realtime:** `socket.io` live sessions for scene collaboration, plus
  `POST /files/:id/assets/*` for presigned canvas image uploads (Slice 13).
- **Contract:** `CanvasContent` in `@mellon/shared`
  (`packages/shared/src/files/types.ts`).

Since **Slice 29**, a canvas uses a server-authoritative live session. Canvas
does not use the txt/md/note `PATCH` + `contentVersion` conflict path while a
session is active.

## Data shape

Each `.canvas` file stores one JSON object in `File.content` (Postgres JSONB):

```json
{
  "elements": [/* shapes, text, arrows, image refs */],
  "appState": {/* zoom, scroll, colors, viewport… */},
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
  └── CanvasEditorPane          # live-session + upload hooks, asset hydration, Suspense
        ├── EditorHeader        # breadcrumb and live save status
        ├── PresenceBanner      # viewers and editors
        └── CanvasEditor        # lazy default export (memo'd)
```

| File                                                        | Role                                                                                                |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `features/editors/canvas/components/CanvasEditorPane.tsx`   | Hydrates assets, wires the live session and upload hooks, and displays presence                     |
| `features/editors/canvas/components/CanvasEditor.tsx`       | `<Excalidraw />` wrapper; applies server scene updates without changing local viewport or selection |
| `features/editors/canvas/hooks/use-canvas-live-session.ts`  | Joins, commits, applies scene state, and publishes cursor awareness                                 |
| `features/editors/canvas/hooks/use-canvas-asset-uploads.ts` | Immediate presign → PUT → confirm per new image                                                     |
| `features/editors/canvas/api/assets.api.ts`                 | Asset presign/confirm; direct `fetch` to signed URL                                                 |
| `features/editors/canvas/utils/canvas-content.ts`           | Parse, hydrate, payload, `cleanAppState`, dirty key                                                 |
| `features/editors/canvas/utils/canvas-excalidraw-config.ts` | `UIOptions` + Mellon default colors                                                                 |
| `features/editors/canvas/styles/canvas-excalidraw.css`      | Hide menu / library via CSS                                                                         |
| `features/realtime/api/canvas-session-client.ts`            | Typed `canvas:*` socket event emitters                                                              |
| `features/realtime/utils/live-canvas-session-registry.ts`   | Identifies files whose cache updates must not overwrite a live scene                                |

Entry: `EditorsPane` branches on `file.type === 'canvas'` and mounts
`CanvasEditorPane` with `fileData.content`/`fileData.contentVersion` from `useFile`.

## Live session, persistence & asset uploads

1. On open, the client emits `canvas:join`; Nest loads a cold session from
   Postgres if needed, joins the socket to `canvas:${fileId}`, and returns
   `canvas:state` containing the authoritative `elements` and `files`.
2. Excalidraw remains uncontrolled for local interaction. A completed pointer
   gesture emits `canvas:commit`; text edits also use a short 350 ms debounce.
   The server merges elements through `mergeCanvasElements` in
   `@mellon/shared`, using Excalidraw `version` and `versionNonce`, then
   broadcasts the merged `canvas:update` scene to the room.
3. `canvas:awareness` carries cursor positions and names separately from scene
   state. The client throttles awareness, and the gateway applies a separate
   awareness rate limit so cursor traffic does not consume the commit budget.
4. Nest keeps the session in an in-memory `CanvasSessionStore`. It flushes
   changed `elements` and `files` to Postgres after about 3 seconds and when
   the last participant leaves, then disposes the session. This is deliberately
   single-instance: there is no Redis or Yjs.
5. Flushes emit `file.content.updated` to non-participants only. The client
   also ignores that event while the file is registered as a live canvas
   session, preventing a persisted snapshot from overwriting the active scene.
6. Guests may join and receive state and awareness, but the gateway rejects
   their commits.

The session payload is only `elements` plus confirmed `files` refs. Viewport,
selection, active tool, and other `appState` remain local. The persisted
content retains its existing `appState` when the session flushes.

New images still upload immediately through the existing presign → PUT →
confirm path. After confirmation, their `{ id, mimeType, key }` refs are
included in the next live commit; receiving clients hydrate them from
presigned GET URLs.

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

## Mellon component library

Excalidraw's built-in Library UI stays hidden. Mellon ships its own insert
panel (`features/editors/canvas/library/`) backed by
`@mellon/shared` `canvas-library`:

- **System design** — 12 components (service, database, cache, queue, …)
  from Slice 31.
- **User flow** — 12 flow components (start, step, decision, …) from
  Slice 37.

Insert clones library elements at viewport center. The same component sets
are the target of Diagram IR conversion (below).

## Assistant → Diagram IR → canvas

The Diagram Stage (`POST /assistant/generate-diagram`) asks the model for
constrained **Diagram IR** (`system-design` | `user-flow`), not Excalidraw
JSON. `@mellon/shared` `diagram/` validates the IR, maps components onto the
library above, lays them out from hints, and builds `CanvasContent`. The
backend creates the `.canvas` file through `FilesService` like any other
create. Vocabulary and the no-agent-loop decision live in
[ASSISTANT.md](ASSISTANT.md) and
[ADR-0001](adr/0001-explicit-context-only-assistant.md).

## Not in v1 (future polish)

- Export PNG/SVG from Mellon
- Custom color palette in the picker (only default stroke/bg from tokens today)
- Excalidraw's native shape-libraries sidebar (deliberately hidden; Mellon
  panel above is the supported insert path)
