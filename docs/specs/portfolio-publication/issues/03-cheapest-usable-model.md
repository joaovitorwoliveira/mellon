# Cheapest usable model

Status: ready-for-agent

## Parent

[Portfolio publication (Slices 38–41)](../spec.md)

## What to build

The assistant runs on the cheapest provider model that can still carry the
kickoff flow, so a demo budget stretches further.

Model ids must be enumerated from the provider's models endpoint using the
configured API key — **do not guess or invent model ids**. The author confirms
which of the real ids is the cheapest usable one before anything is changed.

The free model id is configured in the backend environment and its example file.
`resolveModelId` branches only on the paid plan, falling through to the free id
for everyone else, so every caller must be verified to still resolve after the
change, and the service-unavailable path for an unset id must stay intact.

The swap is provisional in one direction: if the cheaper model cannot produce
valid Diagram IR during the shakedown pass, the configuration reverts. That
confirm-or-revert is an acceptance criterion of "Live shakedown pass and quota
calibration", not of this ticket.

Production environment changes are out of scope and remain the author's action.

## Acceptance criteria

- [ ] Available model ids are enumerated from the provider rather than assumed,
      and the list is reported to the author
- [ ] The author has confirmed the target id before it is applied
- [ ] The free model id is updated in the backend environment example and the
      local environment file
- [ ] Every caller of the model resolution helper still resolves a model id for a
      free-plan workspace, and an unset id still produces the
      service-unavailable failure
- [ ] The paid model id and the paid branch of the resolution helper are left
      untouched
- [ ] Typecheck, tests and lint pass across the monorepo

## Blocked by

- None — can start immediately (requires one input from the author: the confirmed
  model id)
