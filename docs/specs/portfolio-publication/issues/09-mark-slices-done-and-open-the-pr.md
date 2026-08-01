# Mark Slices 38–41 done and open the PR

Status: ready-for-agent

## Parent

[Portfolio publication (Slices 38–41)](../spec.md)

## What to build

The internal record matches reality, and the four slices land as one reviewable
publication event.

The roadmap's four open slices move into its Completed section, following the
existing convention there: two lines each, roughly 170 characters, linking to code
or docs instead of restating the work. Where a decision changed during execution —
the spend ceiling being the prepaid balance rather than the entitlement, a model
swap kept or reverted, a dropped item — the entry should reflect what actually
happened rather than what was planned.

The work is then verified across the monorepo and opened as a single pull request
to `main` from the shared branch, with one commit per slice. This deviates from the
repository's one-branch-per-slice convention deliberately: the four slices are one
publication event, the shakedown could not be evaluated until the entitlement and
model changes were in the tree, and the README describes the state the other three
produce.

Deploying is not part of this ticket. Production environment variables and the
hosting deploy are the author's action after merge — do not touch the hosting
provider.

## Acceptance criteria

- [ ] Slices 38 through 41 appear in the roadmap's Completed section in the
      two-line convention, and no longer appear as open slices
- [ ] Entries record what actually happened, including any decision that changed
      during execution
- [ ] Typecheck, tests and lint all pass across the monorepo
- [ ] The branch carries one commit per slice
- [ ] A single pull request to `main` is open, describing the publication as one
      event and linking the spec
- [ ] No production environment variable or hosting configuration is modified

## Blocked by

- Demo-sized assistant quota
- Remove every upgrade affordance
- Cheapest usable model
- Roadmap surfaces out, feedback channel in, About block
- Promissory copy pass
- Readable failure when Diagram IR is invalid
- Live shakedown pass and quota calibration
- README with the portfolio story, live URL and screenshots
