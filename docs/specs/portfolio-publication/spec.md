# Portfolio publication (Slices 38–41)

Status: ready-for-agent

## Problem Statement

Mellon is a running, deployed product that still presents itself as a commercial
one under active development, and it is no longer being built as either. Three
different people hit a different edge of that mismatch.

A stranger who lands on the deployment is invited to upgrade to a paid plan that
does not exist and never will, is shown a public roadmap of features nobody is
going to build, and is asked for feedback about pricing. If they run the
assistant kickoff flow, they can consume an unbounded share of a small prepaid
LLM balance, and if the flow fails they may see a raw Diagram IR validation
error instead of a sentence they can act on.

A recruiter or peer who lands on the repository reads 112 lines of `pnpm install`
instructions and learns nothing about what the product is, what it does, or why
it stopped — which is the most interesting thing about it.

The author, who is also the exact target user, needs the project to stop costing
attention: no support commitment implied to anyone, no promises left standing in
the UI, and a spend ceiling that is understood rather than hoped for.

## Solution

Publish Mellon as what it is: a public, free-only, running portfolio project.

The visitor gets a product that behaves like a real product and stops promising
things. Plan limits still exist and still say so plainly, but no screen offers a
way out of them, because there isn't one. Assistant usage is capped low enough
that one visitor cannot drain the prepaid balance in a sitting, and generous
enough that they can still reach a materialized document and a diagram canvas.
When the assistant does fail, the message reads as a sentence.

The recruiter or peer gets a repository whose first screen says what the product
is, what it does, what it is built with, and one line about why it is not a
commercial product, with a link to the full argument that is already written in
the internal roadmap. A live URL and a few screenshots make that legible without
cloning anything.

Everyone who uses it can find, in one reachable place, an honest statement that
this is a public project with no support commitment, plus a link to the source.

## User Stories

### The visiting stranger

1. As a first-time visitor, I want to sign up and reach a working workspace, so
   that I can judge the product without reading documentation first.
2. As a first-time visitor, I want to run the full kickoff flow (Brainstorm →
   Grill → Spec → Diagram) to completion on a fresh account, so that I see what
   the product actually does rather than an error.
3. As a first-time visitor, I want to reach a materialized markdown document and
   a diagram canvas without help, so that the product proves its own thesis to
   me.
4. As a first-time visitor, I never want to be offered an upgrade, so that I am
   not asked to consider a purchase that is not available.
5. As a first-time visitor, I do not want to be asked what I would pay for, so
   that the product does not treat me as a pricing research subject.
6. As a first-time visitor, I want to see no roadmap of upcoming features, so
   that I do not form expectations that will never be met.
7. As a visitor who hits a limit, I want to be told plainly what the limit is
   and that I have reached it, so that I understand the state I am in.
8. As a visitor who hits a limit, I do not want a button that promises relief and
   delivers a feedback form, so that I am not sent down a dead end.
9. As a visitor whose assistant quota runs out mid-flow, I want a message that
   says the quota is exhausted and when it resets, so that I know it is a limit
   and not a bug.
10. As a visitor whose diagram generation fails, I want a message I can
    understand and act on, so that I do not see internal validation output.
11. As a visitor whose diagram generation fails, I want the option to try again
    without restarting the conversation, so that one bad generation does not
    cost me the whole flow.
12. As a visitor, I want to know that this is a public project with no support
    commitment before I trust it with real planning documents, so that I can
    make an informed choice.
13. As a visitor, I want to find a link to the source repository from inside the
    product, so that I can read the code behind what I just used.
14. As a visitor who finds a bug, I want a way to report it, so that the effort
    of noticing is not wasted.
15. As a Portuguese-speaking visitor, I want every revised string to exist in
    `pt-BR` as well as `en`, so that the product does not fall back to English
    on the screens that changed.

### The recruiter or peer reading the repository

16. As a recruiter, I want the first screen of the README to tell me what the
    product is and does, so that I do not have to infer it from a setup guide.
17. As a recruiter, I want a live URL near the top, so that I can see the thing
    running in one click.
18. As a recruiter, I want two or three screenshots, so that I understand the
    product in seconds even if I never click through.
19. As a recruiter, I want the stack stated plainly, so that I can match it
    against what I am hiring for.
20. As a peer, I want one line on why the project is not a commercial product
    with a link to the full reasoning, so that I can choose how deep to go.
21. As a peer, I want the full argument to be a real argument — a destination
    product losing to the tools that already hold the center of gravity — so
    that I can evaluate the judgment, not just the code.
22. As a peer, I want to see that plan gating, quotas, and rate limits were
    actually implemented and are still in the code, so that "free-only" reads as
    a decision rather than as something never built.
23. As a peer, I want the roadmap's record of dropped slices and their reasons to
    stay readable, so that I can see what was decided against and why.
24. As a developer cloning the repository, I want the setup instructions to still
    be complete and findable, so that reorganizing the README does not cost me
    the ability to run it.
25. As a developer reading the README, I want the seeded dev credentials clearly
    marked as local seed data, so that they do not read as leaked secrets.

### The author

26. As the author, I want a single free tier, so that there is no second tier to
    reason about.
27. As the author, I want `PAID` to remain in the plan type and the gating checks
    to remain in place, so that the capability stays demonstrable and dormant
    rather than deleted.
28. As the author, I want the worst-case LLM spend described honestly, so that
    the exit criterion is a true statement rather than a comforting one.
29. As the author, I want the assistant quota calibrated against a measured flow
    rather than a guess, so that the cap is neither decorative nor a demo
    blocker.
30. As the author, I want the concrete prepaid balance figures out of the
    published roadmap text, so that the demo budget is not advertised.
31. As the author, I want no orphaned modules left behind, so that removing the
    upgrade surfaces does not silently kill the feedback relay.
32. As the author, I want the four slices to land as one reviewable publication
    event, so that the history records the decision as a single act.
33. As the author, I want the roadmap updated to mark Slices 38–41 done, so that
    the internal record matches reality.
34. As the author, I want the production deploy to stay my own action, so that no
    agent pushes to Railway on my behalf.

## Implementation Decisions

### Ordering and delivery

Execution order is 38 → 39 → 40 → 41, because the shakedown must judge the flow
as it will ship (cheaper model, lower quota), and the portfolio story describes
the state the first three produce.

All four slices land on one branch with one commit per slice and a single PR to
`main`. This deviates from the repository's one-branch-per-slice convention
(`feat/slice-37` → PR #26) deliberately: the four slices are one publication
event, Slice 40 cannot be evaluated until Slice 38 is in the tree, and Slice 41
rewrites text that depends on the other three.

Deployment is explicitly not part of the work. Production env changes and the
Railway deploy are the author's action after merge.

### Slice 38 — Free-only demo mode

The single free tier is expressed by lowering `maxLlmTokensPerMonth` on the
`FREE` entitlements in `@mellon/shared` to a demo-sized budget. `PAID` stays in
the `UserPlan` type, in `PLAN_ENTITLEMENTS`, and in every backend limit check, so
the gating code is dormant rather than removed.

The provisional value is 300,000 tokens per workspace per month. It is
provisional by design: the final value is set during Slice 40 from the measured
consumption of one complete kickoff flow, targeting roughly twice that
measurement. The tension being managed is real in both directions — the
per-request prompt budget is 24,000 tokens, so a four-Stage conversation with a
full context window can approach the cap, and a cap that stops the flow mid-
Diagram breaks this slice's own exit criterion.

**The spend bound is the prepaid provider balance, not the entitlement.** Usage
is metered per workspace per month (`AssistantUsage`, keyed by workspace and
period start), the free tier allows three owned workspaces per user, and signup
is open — so the entitlement bounds what one workspace consumes and nothing
more. A global instance-wide cap and a move to per-user metering were both
considered and rejected: the first is new backend aggregation code, the second is
a schema migration, and neither closes the hole across distinct accounts. The
prepaid balance with no auto-recharge is an external, absolute ceiling, and the
slice's exit criterion is rewritten to say that plainly instead of claiming the
entitlement bounds spend.

Every upgrade affordance is removed. `PaidPlanInterestDialog` and its hook are
deleted, along with all six call sites (the sidebar rail, the workspace switcher,
the settings account section, the file tree, the workspace section, and the
members section), the `onNeedMore` prop chains that feed them through the tree
create actions and the tree context menu, and the plan i18n keys in both
catalogs. The dialog only posted to the generic feedback endpoint, so no backend
contract changes.

The existing plain-language limit messages stay ("3 of 3 workspaces",
"N of M files used"); only the call to action is removed. The user is left
looking at a fact rather than a closed door. Raising the limits so nobody
notices them was rejected — the visible gating is evidence that entitlements were
implemented.

The plan block in the settings account section is removed entirely, along with
its free/paid labels and access descriptions. A row reading "Free plan" carries
no information when no other plan exists.

For the model: the currently configured free model id is `kimi-k2.6` and the paid
one is `kimi-k3`, and `resolveModelId` branches only on `plan === 'PAID'`. Model
ids will be enumerated from the provider's models endpoint using the local API
key rather than guessed, the author confirms the cheapest usable id, and the
swap is only kept if it survives the Diagram Stage during the Slice 40 pass —
otherwise the configuration reverts. The coupling is deliberate to name: a weaker
model is the most likely cause of invalid Diagram IR, and the shakedown must not
be spent fixing symptoms of a bad model choice.

### Slice 39 — Portfolio copy and surface cleanup

The settings roadmap section, the roadmap feedback form, the public roadmap
document, their route, and their i18n keys are all removed.

**Removing both the roadmap form and the paid-plan dialog orphans the entire
feedback feature** — they are its only two consumers, so the frontend feedback
API and submit hook, the backend `FeedbackModule`, and its Brevo relay would all
lose their last caller. A new discreet feedback entry point in Settings reuses
the existing generic submit hook, keeping the module and its transactional email
template alive and demonstrable. On a public portfolio project this is also the
channel a peer uses when they find a bug. Deleting the feature outright and
keeping it callable-but-unreachable were both rejected — the second would be
genuine dead code, unlike the deliberately dormant `PAID` gating.

The UI's stance is a single honest statement, not a disclaimer spread across
screens: one "About" block in Settings saying what Mellon is, that it is a public
project with no support commitment, and linking the repository. Everything else
behaves like a normal product. Declaring the portfolio framing during onboarding
was rejected because it casts the visitor as an evaluator before they have seen
the product work, which undercuts what Slice 40 is trying to achieve.

A copy pass over both i18n catalogs removes promissory language — paid plans
coming, we will be in touch, and similar.

### Slice 40 — Assistant flow shakedown

The assistant's error handling is more mature than the roadmap assumed: the send
path already distinguishes a `409` conflict, `PLAN_LIMIT_REACHED` with a
formatted reset date, provider unavailability, and a lost connection, and the
panel already renders diagram failures in a form error. The gap is message
_content_, not missing handling.

The audit is scoped to the two failure modes Slice 38 introduces, both forceable
locally with no LLM spend:

1. **Quota exhausted mid-flow** — reachable by setting the entitlement to zero.
2. **Invalid Diagram IR** — reachable by stubbing a malformed generation.

The invalid-IR path currently throws a bad-request carrying the raw generation
error, which the panel renders verbatim, so a stranger can be shown Diagram IR
validation output. That message becomes something a non-author can act on, with
the technical detail preserved in the server log rather than discarded.

Also worth noting during the audit: a failed diagram generation has already
debited tokens, so with a 300,000-token cap two consecutive failures can exhaust
the quota before the visitor ever sees a canvas. This interacts directly with the
calibration decision above.

A broad shallow sweep of every empty and error state, and a walkthrough of only
the happy path, were both rejected in favour of testing what this effort changed.

The author then runs one real pass as a first-time user and reports only what
read as broken or confusing; measured usage from that pass sets the final quota.
Judgment about what a stranger finds confusing stays with the human who is the
target user.

### Slice 41 — Portfolio story

The README is restructured rather than replaced: the story occupies the first
screen (what it is, what it does, the stack, one line on why it is not a
commercial product), and the existing setup instructions move essentially intact
to a "Running locally" section at the end. One entry point, no new file, and
anyone cloning still finds the setup.

The "why it stopped" line links to the direction-change anchor at the top of the
internal roadmap, which already contains the full argument. The argument is not
duplicated into the README.

Consequences of that link, both handled here: with the public roadmap document
deleted in Slice 39, the internal roadmap becomes the project's public reasoning
artifact (it already was publicly readable — the repository is public; the link
only causes it to be read), and its concrete prepaid balance and
development-spend figures are removed from the Slice 38 text. The quota number
lives in code, which is where it matters.

The README carries the live deployment URL at the top and two or three
screenshots (tree with an editor, a canvas, the assistant panel) committed under
the docs assets directory. No deployment URL currently appears anywhere in the
repository.

The seeded dev credentials already in the README are kept but clearly marked as
local seed data.

The roadmap is updated to mark Slices 38–41 done, following the existing
two-line-per-entry convention in its completed section.

## Testing Decisions

A good test here asserts what a user or an API client observes — the message a
visitor reads, the status a client receives, the value the entitlement exposes —
and never how the code arrives there. None of this work should introduce a test
that would fail on a rename or a refactor that preserved behavior.

**Exactly one new test case across the whole effort**, at the highest existing
seam, plus mechanical constant updates. Seams are reused; none are created.

- **Entitlement values and limit messages** — the existing shared entitlements
  unit test already asserts the free token allowance and the generated limit
  message. Updating it to the new value is a mechanical edit at an existing seam.
- **Assistant quota enforcement** — three existing assistant use-case specs
  (send message, materialize stage document, materialize diagram canvas) each
  pin the free plan limit as a local constant. These are mechanical edits.
- **Invalid Diagram IR surfacing as a readable message** — one new case in the
  existing assistant e2e spec. This is the highest seam available for the
  behavior: it goes through the HTTP boundary, the provider is already stubbed
  there, and the file already contains the closest prior art — the case that
  refuses a turn when the workspace has exhausted its monthly quota, alongside
  cases for provider failure before any chunk, mid-stream failure, and client
  abort. A duplicate assertion at the use-case level was considered and rejected;
  the e2e case proves the contract a client actually sees.
- **Frontend removals — no tests, by convention.** All fifteen frontend tests
  live under `utils` directories and cover pure functions; the project has no
  component or DOM testing setup. Adding one for a deletion would invent a
  convention. The guarantee comes from `tsc` and eslint catching unreferenced
  imports and props.
- **i18n catalog parity — the typechecker is the seam.** The catalog type is
  derived from the `en` catalog and every locale is required to satisfy it, so
  deleting or renaming an `en` key without doing the same in `pt-BR` is a compile
  error. No parity test is needed or should be added.

Full verification before the PR: typecheck, test, and lint across the monorepo.

## Out of Scope

- **Deploying.** Production environment variables and the Railway deploy are the
  author's action after merge. No agent touches the hosting provider.
- **A global instance-wide token cap** and **per-user token metering**. Both were
  considered as ways to close the multi-workspace and multi-account quota hole,
  and both were rejected as investment against an adversary a portfolio project
  does not have.
- **Removing `PAID`** from the plan type, the entitlements table, or the backend
  limit checks. The gating stays dormant on purpose.
- **Deleting the feedback feature**, its backend module, or its Brevo template.
- **Raising or lowering** the non-LLM entitlements (owned workspaces, members per
  workspace, files per workspace). Only the token allowance changes.
- **Everything the direction change already dropped:** the assistant refinement
  slice, the standalone UI refinement pass, content confidentiality and
  envelope/end-to-end encryption, and GitHub docs sync.
- **General assistant quality work.** Slice 40's bar is "a stranger gets
  through it", not "it is good". Anything that reads as a taste improvement
  rather than a broken or confusing state is out.
- **Component or DOM testing infrastructure** for the frontend.
- **A bilingual README.** English only, consistent with the rest of the
  repository's documentation.

## Further Notes

Three inputs are still outstanding from the author and block only the parts that
depend on them:

1. **The live deployment URL** — not recorded anywhere in the repository, and
   required by the README's first screen.
2. **Screenshots** — either supplied by the author or captured against the
   deployment; the decision of which was not made.
3. **A staged deletion of the design-system tool's config file** sits in the
   working tree from before this effort. It either rides along in the first
   commit or is reverted; the author has not said which.

The provider model listing is a prerequisite for the model decision and will be
fetched rather than assumed. Model ids are not guessed.

The roadmap's original target for this work was the weekend of 2026-07-25, which
has passed; the target is now this session.
