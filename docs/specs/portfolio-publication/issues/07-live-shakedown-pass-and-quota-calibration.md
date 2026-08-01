# Live shakedown pass and quota calibration

Status: ready-for-human

## Parent

[Portfolio publication (Slices 38–41)](../spec.md)

## What to build

A first-time visitor reaches a materialized document and a diagram canvas without
help, and the token allowance is set from a measurement rather than a guess.

The author runs the kickoff flow end to end as a stranger would — Brainstorm,
Grill, Spec, Diagram — on the shipping configuration, and reports only what read
as broken or confusing. Judgment about what confuses a stranger stays with the
human who is the target user; this is why the ticket is not agent-grabbable.

Two outputs follow from the pass:

**The final allowance.** Recorded usage for the completed flow is read from the
assistant usage records, and the free tier's monthly token allowance is set to
roughly twice one complete flow. Account for the fact that a failed diagram
generation has already debited tokens, so the budget must absorb a retry.

**Confirm or revert the model.** If the cheaper model could not produce valid
Diagram IR, or degraded the Spec stage badly enough that the flow reads as
broken, the model configuration reverts to the previous free model id and the
roadmap records why the swap was dispensed with.

A light visual pass over the assistant panel and the markdown / note editors is in
scope, limited to inconsistencies actually noticed during the runs. Anything that
is a taste improvement rather than a broken or confusing state is out.

## Acceptance criteria

- [ ] The full kickoff flow has been run to completion at least once on the
      shipping configuration, ending in a materialized document and a diagram
      canvas
- [ ] Token consumption for one complete flow is recorded from the usage records
- [ ] The free tier's monthly token allowance is set from that measurement, with
      headroom for a failed generation and a retry, and the entitlement tests are
      updated to match
- [ ] The cheaper model is either confirmed as usable or reverted, with the
      outcome recorded in the roadmap
- [ ] Dead ends, unclear affordances and error or empty states reported from the
      pass are either fixed or explicitly deferred with a reason
- [ ] Any visual fixes are limited to inconsistencies noticed during the runs
- [ ] Typecheck, tests and lint pass across the monorepo

## Blocked by

- Demo-sized assistant quota
- Remove every upgrade affordance
- Cheapest usable model
- Roadmap surfaces out, feedback channel in, About block
- Promissory copy pass
- Readable failure when Diagram IR is invalid
