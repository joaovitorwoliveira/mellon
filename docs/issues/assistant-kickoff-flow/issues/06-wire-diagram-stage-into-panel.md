Status: resolved

# 06 — Wire Diagram stage into the assistant panel

## Parent

[Assistant kickoff flow spec](../spec.md)

## Blocked by

05 — Diagram generation pipeline (system design only)

## What to build

Expose the Diagram stage in the assistant panel: the user can select/enter the `diagram` skill, describe an architecture, and trigger generation. On successful pipeline output (ticket 05), a new canvas file is created in the project (materialization-style — fresh file, not inserted into whatever canvas happens to be open), and the generated Excalidraw elements are inserted using the same viewport-center-insert mechanism Slice 31's component library already uses (clone with fresh ids, center at viewport, append to scene, select).

On pipeline failure (both attempts invalid), the user sees a clear error, and no canvas file is created.

## Acceptance criteria

- [x] The `diagram` skill is selectable from the existing assistant skill picker.
- [x] Describing an architecture and triggering generation calls the ticket-05 pipeline end to end.
- [x] On success, a new `.canvas` file is created in the project tree, and the generated elements are inserted at the viewport center, selected, exactly as Slice 31's library insert behaves.
- [x] On pipeline failure, a clear error is shown in the assistant panel and no canvas file is created.
- [x] The new canvas file appears in the tree live, consistent with existing realtime file-creation behavior.

## Answer

### API

`POST /assistant/generate-diagram`

Request (`GenerateDiagramCanvasRequest`):

```ts
{ folderId?: Id | null; openFileId?: Id | null }
```

Response: `FileWithContentDto` (new `CANVAS` file) on success.

Uses the session chat history plus session `@mention`s and optional open file as context sources, then runs `generateDiagramUseCase` (validate + one retry). On `{ ok: false }`, responds `400` with the pipeline error and creates no file.

### Canvas creation

On success, `materializeDiagramCanvasUseCase` builds content via `canvasContentFromDiagramElements` (centers converted library elements at the default scene origin — brand-new canvas equivalent of viewport-center insert; IDs were already freshened in IR→elements conversion) and creates `Diagram.canvas` through `FilesService.create` (realtime `file.created`).

### Panel

With the `diagram` skill selected, a Generate diagram action calls the endpoint; failures surface in the panel error strip; success toasts, opens the new canvas, and updates the tree (optimistic + realtime).
