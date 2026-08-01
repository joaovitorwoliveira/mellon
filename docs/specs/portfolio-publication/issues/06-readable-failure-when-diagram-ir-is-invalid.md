# Readable failure when Diagram IR is invalid

Status: ready-for-agent

## Parent

[Portfolio publication (Slices 38–41)](../spec.md)

## What to build

A visitor whose diagram generation fails reads a sentence they can act on, not
Diagram IR validation output.

Today the diagram materialization use case raises a bad-request carrying the raw
generation error, and the assistant panel renders that text verbatim in a form
error. With a cheaper model, invalid IR is the most likely failure a stranger
will hit, so what they see must be a user-facing message, with the technical
detail preserved in the server log rather than discarded.

This ticket also verifies the other failure mode this effort introduces: a
workspace whose quota is exhausted part-way through the flow. That path is
already implemented — the send path distinguishes conflict, plan limit with a
reset date, provider unavailability and a lost connection — so the work is
confirming it renders correctly with the entitlement forced to zero, and fixing
it only if it does not.

Both modes are reachable locally without spending any LLM budget: force the
entitlement to zero for the first, stub a malformed generation for the second.

Worth carrying into the calibration ticket: a failed diagram generation has
already debited tokens, so two consecutive failures can exhaust a demo-sized
quota before the visitor ever reaches a canvas.

Scope discipline: this is not general assistant quality work. The bar is "a
stranger gets through it", not "it is good".

## Acceptance criteria

- [ ] An invalid Diagram IR generation produces a user-facing message that names
      what happened and what the visitor can do, with no validation internals
- [ ] The underlying technical detail is written to the server log
- [ ] A new case in the existing assistant e2e spec asserts the client-visible
      message for an invalid generation, using the already-stubbed provider
- [ ] No duplicate assertion of the same behaviour is added at the use-case level
- [ ] The quota-exhausted path is exercised with the entitlement forced to zero
      and confirmed to render the reset date correctly
- [ ] Retrying a failed generation does not require restarting the conversation
- [ ] No unrelated assistant polish is included
- [ ] Typecheck, tests and lint pass across the monorepo

## Blocked by

- Demo-sized assistant quota
- Cheapest usable model
