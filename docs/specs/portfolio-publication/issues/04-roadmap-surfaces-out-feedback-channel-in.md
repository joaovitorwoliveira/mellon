# Roadmap surfaces out, feedback channel in, About block

Status: ready-for-agent

## Parent

[Portfolio publication (Slices 38–41)](../spec.md)

## What to build

Settings stops advertising features nobody is going to build, and gains an honest
statement of what Mellon is.

The roadmap section and the roadmap feedback form are removed from Settings,
along with their navigation entry and the public roadmap document they rendered.

**Removing that form orphans the entire feedback feature.** It and the paid-plan
interest dialog were its only two consumers, so the frontend feedback api and
submit hook, the backend feedback module, and its Brevo relay would all lose
their last caller. So this ticket also adds a discreet feedback entry point in
Settings that reuses the existing generic submit hook — on a public portfolio
project this is the channel a peer uses when they find a bug, and it keeps the
transactional email integration alive and demonstrable. Do not delete the
feedback module, and do not leave it callable but unreachable.

Settings also gains a single "About" block: what Mellon is, that it is a public
project with no support commitment, and a link to the source repository. This is
the one place the framing is stated. Do not spread disclaimers across other
screens, and do not add it to onboarding — casting the visitor as an evaluator
before they have seen the product work undercuts the shakedown's goal.

Every string added or changed must exist in both the `en` and `pt-BR` catalogs.
The catalog type is derived from `en` and every locale must satisfy it, so a
missing translation is a compile error rather than a runtime fallback.

## Acceptance criteria

- [ ] The roadmap section, the roadmap feedback form, their navigation entry and
      their i18n keys no longer exist
- [ ] The public roadmap document is deleted
- [ ] A discreet feedback entry point in Settings submits through the existing
      generic feedback hook, and a submitted report still reaches the Brevo relay
- [ ] The backend feedback module, its route, its DTOs and its email template are
      unchanged and still reachable from the UI
- [ ] Settings shows an About block stating what Mellon is, that there is no
      support commitment, and linking the repository
- [ ] No disclaimer or portfolio framing is added to onboarding or any other
      screen
- [ ] All new and changed strings exist in both catalogs
- [ ] Typecheck, tests and lint pass across the monorepo

## Blocked by

- None — can start immediately
