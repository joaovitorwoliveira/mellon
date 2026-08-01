# Demo-sized assistant quota

Status: ready-for-agent

## Parent

[Portfolio publication (Slices 38–41)](../spec.md)

## What to build

A workspace's monthly assistant allowance drops to a demo-sized budget, so one
visitor running the kickoff flow cannot consume an outsized share of the prepaid
LLM balance. When a workspace crosses the allowance, the assistant refuses the
turn and the panel says the quota is exhausted and when it resets — the behaviour
that already exists, now reachable at a realistic budget.

The value is provisional. It is set here so the flow can be exercised, and
finalised in "Live shakedown pass and quota calibration" from a measured flow.

This ticket also corrects the roadmap's claim about spend. Usage is metered per
workspace per month, the free tier allows three owned workspaces per user, and
signup is open, so the entitlement bounds what one workspace consumes and nothing
more. The real ceiling is the prepaid provider balance with no auto-recharge, and
the Slice 38 exit criterion should say that rather than implying the entitlement
bounds total spend.

`PAID` stays in the plan type, in the entitlements table, and in every backend
limit check. It is dormant on purpose, not removed.

## Acceptance criteria

- [ ] The free tier's monthly LLM token allowance is 300,000; no other free
      entitlement (owned workspaces, members, files) changes
- [ ] `PAID` remains present in the plan type, the entitlements table, and the
      backend limit checks
- [ ] The shared entitlements unit test asserts the new allowance and its
      generated limit message
- [ ] The three assistant use-case specs that pin the free plan limit as a local
      constant are updated to the new value
- [ ] A workspace at or past the allowance is refused with the plan-limit error
      code, and the assistant panel renders the quota-exhausted message with the
      reset date
- [ ] The Slice 38 exit criterion in the roadmap names the prepaid balance as the
      absolute ceiling and describes the entitlement as preventing a single
      workspace from draining it in one sitting
- [ ] Typecheck, tests and lint pass across the monorepo

## Blocked by

- None — can start immediately
