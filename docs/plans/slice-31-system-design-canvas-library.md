# Slice 31 — System-design canvas library

Implementation plan. Written 2026-07 after a research + decision session; the
decisions below are settled — do not relitigate them, but flag anything that
turns out to be technically impossible.

## Context

Canvas today ([CANVAS.md](../CANVAS.md)) exposes only Excalidraw's generic
tools — shapes, pencil, text, arrows. Drawing a system design (API behind a
load balancer, a cache in front of a database) means hand-drawing every box.
The goal: a curated set of pre-built system-design components a user inserts
in one click, so sketching an architecture in Mellon is fast. Reference
product: Eraser.io.

The enabling facts, confirmed in research:

- **Excalidraw stays.** Each component is a grouped set of plain Excalidraw
  elements (shape + editable label). The Slice 29 live session,
  `mergeCanvasElements` (which merges on Excalidraw `version`/`versionNonce`),
  persistence, and the asset flow work unchanged. No new file type, no
  `CanvasContent` change, no backend change (starter kit aside). Alternatives
  (tldraw — paid license; React Flow — different node/edge data model needing
  a new file type and collab model) were evaluated and rejected: all discard
  the Slice 29 investment.
- **Programmatic insertion needs no new infra.**
  `use-canvas-live-session.ts` already exports `queueCommit` (used today by
  asset uploads), and `onChange` already schedules a commit when the dirty
  key changes. Inserting elements via `excalidrawAPI.updateScene` flows
  through the existing commit → merge → broadcast path.

## Settled decisions

1. **Mellon-styled panel, not the native library sidebar.** The native
   sidebar (seedable via `initialData.libraryItems`) has Excalidraw styling,
   a "Browse libraries" link to an external site, and per-browser
   localStorage persistence. Mellon already hides it deliberately
   (`canvas-excalidraw.css`). The panel follows [DESIGN.md](../DESIGN.md)
   theme tokens. The native sidebar stays hidden.
2. **Click inserts at viewport center.** The inserted component lands
   selected so the user can drag it immediately. Drag-from-panel is future
   polish, not v1.
3. **Geometry adapted from community libraries.** Start from MIT-licensed
   items in [excalidraw-libraries](https://github.com/excalidraw/excalidraw-libraries)
   (system-design and cloud sets exist), normalized to the Mellon palette.
   Curation is a one-off: extract the chosen items, normalize, commit the
   resulting JSON. No build-time pipeline in the repo. Attribution goes into
   `THIRD-PARTY-NOTICES.txt` (Slice 26 precedent).
4. **Component set (7):** database, cache, queue, load balancer, user/actor,
   service, external/cloud service. Static curated set — no user-defined
   items (future / paid-tier candidate).
5. **Colors are canonical light-theme values from one palette module, not
   CSS tokens resolved at insert time.** Element colors are shared data:
   peers on different themes read the same stored value, and Excalidraw's
   dark mode already inverts canvas colors at render (same as user-drawn
   shapes). Resolving theme-dependent tokens at insertion would bake one
   user's theme into shared state. This adjusts the roadmap's original
   "stroke/background from tokens" wording. All values live in a single
   `library-palette.ts`; no hex scattered through item JSON.
6. **Starter kit gains an architecture example canvas** showcasing the
   components, in scope for this slice.
7. **Guests cannot insert.** The panel is hidden when the user cannot edit;
   the gateway already rejects guest commits.

## Design

### Library content (`features/editors/canvas/library/`)

- `library-items.json` (or one file per component if any grows large) —
  normalized Excalidraw elements per component, checked in. Each item's
  elements share a `groupIds` entry and include a bound text label
  (container + `containerId`/`boundElements` pair) so double-click edits the
  label like any Excalidraw text container.
- `library-manifest.ts` — typed manifest: `id`, display name, elements ref.
  Order in the manifest = order in the panel.
- `library-palette.ts` — named color constants (stroke, background per
  component family). Normalization rewrites source-item colors to these.

### Insertion utility

- `cloneLibraryElements(elements)` — fresh `id` per element with remapping
  across `groupIds`, `containerId`, `boundElements`, `frameId`; fresh `seed`;
  `version: 1` and a random `versionNonce` so concurrent inserts by two
  participants never collide in `mergeCanvasElements`. Unit-tested (id remap
  is the one genuinely fragile part of this slice).
- `insertAtViewportCenter(api, elements)` — target scene point from
  `appState` (`scrollX`, `scrollY`, `zoom`, `width`, `height`); offset the
  clone by the delta between its bounding-box center and that point.
- Insert: `api.updateScene({ elements: [...api.getSceneElements(), ...clone],
  captureUpdate: CaptureUpdateAction.IMMEDIATELY })` (lands in undo history),
  set `selectedElementIds` to the clone, then `queueCommit()` from the live
  session (asset uploads are the precedent for this call).

### Panel UI

- Trigger button anchored top-right of the canvas area (where the hidden
  native Library button sat), opening a Mellon panel/popover: grid of
  component previews with names. DESIGN.md tokens throughout; keyboard
  focus management per existing panel patterns.
- Previews rendered at runtime with `exportToSvg` from
  `@excalidraw/excalidraw` (already in the lazy canvas chunk — no extra
  bundle cost), memoized per item + theme. No checked-in preview assets to
  drift from the JSON.
- No search field: seven items don't need one.
- Hidden when `viewModeEnabled` / user cannot edit.

### Theme & visual check

Both themes verified visually: canonical light palette must read correctly
under Excalidraw's dark-mode inversion. If a chosen color inverts badly,
adjust the palette constant — do not special-case per theme.

### Starter kit example

Author the example architecture canvas in the app using the panel, export
the scene JSON, and check it in as a static JSON next to
`workspace-starter-kit.template.ts` (which already builds canvas content via
`canvas-elements.helper.ts` — the static JSON replaces hand-built helpers
for this file). Template adds an `Architecture.canvas` entry to the starter
tree with stable `starter-*`-style element ids.

## Out of scope (future)

- Bound/snap connectors between components.
- Drag-from-panel insertion (ghost preview, pointer-position drop).
- Diagram-as-code (Mermaid/D2 source — synergizes with Slice 33 MCP).
- User-defined/custom library items.
- Panel search.

## Verification

- Insert each of the 7 components into a fresh `.canvas`: lands centered,
  selected, grouped; label edits on double-click; undo removes it.
- Two browser sessions: an insert by one appears live for the other;
  concurrent inserts by both merge without id collisions.
- Reload after the session flush: components persist like any elements.
- Dark and light themes both read correctly (panel and inserted shapes).
- Guest in the workspace: no panel, no insert path.
- New workspace: starter kit contains the architecture example canvas and it
  opens/edits normally.

_Exit:_ open a `.canvas`, insert pre-built system components from the Mellon
panel, and collaborate on them live like any other elements.
