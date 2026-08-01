# Promissory copy pass

Status: ready-for-agent

## Parent

[Portfolio publication (Slices 38–41)](../spec.md)

## What to build

Nothing in the interface implies a paid plan, a support commitment, or an upcoming
feature. A visitor forms no expectation that will not be met.

This is a sweep of both i18n catalogs for language that outlived the commercial
framing: paid plans described as coming, promises to be in touch, wording that
implies someone is standing by, and references to features as planned or upcoming.
Settings and onboarding copy are the densest areas, but the sweep covers both
catalogs rather than a fixed list of screens.

It runs after the upgrade affordances and the roadmap surfaces are gone, because
most of the offending keys are deleted with those components — sweeping first
would mean editing strings that are about to disappear.

Every revised string must exist in both `en` and `pt-BR`; the catalog type makes a
missing twin a compile error.

Judgment calls that are matters of taste rather than a broken promise are out of
scope. The bar is "this claims something untrue", not "this could read better".

## Acceptance criteria

- [ ] No string in either catalog offers, describes or anticipates a paid plan
- [ ] No string promises follow-up contact or implies a support commitment
- [ ] No string presents a feature as upcoming or planned
- [ ] Settings and onboarding copy read as a product that exists rather than one
      being launched
- [ ] Every revised string exists in both catalogs
- [ ] No purely stylistic rewrites are included
- [ ] Typecheck, tests and lint pass across the monorepo

## Blocked by

- Remove every upgrade affordance
- Roadmap surfaces out, feedback channel in, About block
