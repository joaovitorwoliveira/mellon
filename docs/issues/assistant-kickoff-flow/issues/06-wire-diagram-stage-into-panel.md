Status: ready-for-agent

# 06 — Wire Diagram stage into the assistant panel

## Parent

[Assistant kickoff flow spec](../spec.md)

## Blocked by

05 — Diagram generation pipeline (system design only)

## What to build

Expose the Diagram stage in the assistant panel: the user can select/enter the `diagram` skill, describe an architecture, and trigger generation. On successful pipeline output (ticket 05), a new canvas file is created in the project (materialization-style — fresh file, not inserted into whatever canvas happens to be open), and the generated Excalidraw elements are inserted using the same viewport-center-insert mechanism Slice 31's component library already uses (clone with fresh ids, center at viewport, append to scene, select).

On pipeline failure (both attempts invalid), the user sees a clear error, and no canvas file is created.

## Acceptance criteria

- [ ] The `diagram` skill is selectable from the existing assistant skill picker.
- [ ] Describing an architecture and triggering generation calls the ticket-05 pipeline end to end.
- [ ] On success, a new `.canvas` file is created in the project tree, and the generated elements are inserted at the viewport center, selected, exactly as Slice 31's library insert behaves.
- [ ] On pipeline failure, a clear error is shown in the assistant panel and no canvas file is created.
- [ ] The new canvas file appears in the tree live, consistent with existing realtime file-creation behavior.
