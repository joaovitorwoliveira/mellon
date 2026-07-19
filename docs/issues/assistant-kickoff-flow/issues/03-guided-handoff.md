Status: ready-for-agent

# 03 — Guided handoff to next stage

## Parent

[Assistant kickoff flow spec](../spec.md)

## Blocked by

02 — Materialize stage conversation into a document

## What to build

After a document is materialized (ticket 02), show a one-click "guided handoff" action that opens the newly created document in the editor (establishing it as the "open file" context) and switches the assistant panel's active skill to the next stage in the flow (Brainstorm → Grill → Spec → Diagram), in a single action — instead of requiring the user to open the file and reselect a skill separately.

Stage advancement remains UI-gated only: this is a deliberate click, never inferred from model output.

## Acceptance criteria

- [ ] After materializing a document, a guided-handoff action is shown, labeled with the next stage's name (e.g. "Continue to Grill").
- [ ] Clicking it opens the newly created document in the editor.
- [ ] Clicking it also switches the assistant panel's active skill to the next stage's skill, in the same action.
- [ ] The action is only available immediately after a materialization completes for that document — it does not appear speculatively before materialization.
- [ ] No stage/skill change happens from parsing the model's conversational text; only this explicit click changes stage.
