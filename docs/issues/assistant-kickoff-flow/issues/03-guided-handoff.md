Status: resolved

# 03 — Guided handoff to next stage

## Parent

[Assistant kickoff flow spec](../spec.md)

## Blocked by

02 — Materialize stage conversation into a document

## What to build

After a document is materialized (ticket 02), show a one-click "guided handoff" action that opens the newly created document in the editor (establishing it as the "open file" context) and switches the assistant panel's active skill to the next stage in the flow (Brainstorm → Grill → Spec → Diagram), in a single action — instead of requiring the user to open the file and reselect a skill separately.

Stage advancement remains UI-gated only: this is a deliberate click, never inferred from model output.

## Acceptance criteria

- [x] After materializing a document, a guided-handoff action is shown, labeled with the next stage's name (e.g. "Continue to Grill").
- [x] Clicking it opens the newly created document in the editor.
- [x] Clicking it also switches the assistant panel's active skill to the next stage's skill, in the same action.
- [x] The action is only available immediately after a materialization completes for that document — it does not appear speculatively before materialization.
- [x] No stage/skill change happens from parsing the model's conversational text; only this explicit click changes stage.

## Answer

Guided handoff is UI-only wiring after materialization succeeds.

- Shared `KICKOFF_STAGE_SKILL_IDS` + `getNextKickoffSkillId()` define Brainstorm → Grill → Spec (Diagram slots in when that skill lands).
- On materialize success, `AssistantPanel` stores a pending handoff for the new file when a next stage exists, and shows "Continue to {stage}".
- Click expands the parent folder, `select`s the new file (editor open-file context), and sets `selectedSkillId` to the next stage — never from model text.
- Materialize also inserts the file into the tree/file Query cache so the editor can open it immediately.
- Handoff clears on click, skill picker change, or clear conversation; Spec currently has no next stage so no button after Spec materialize.
