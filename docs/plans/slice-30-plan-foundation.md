# Slice 30 — Plan foundation (free vs. paid infrastructure)

Implementation plan. Written 2026-07 after a product/design session; the
decisions below are settled — do not relitigate them, but flag anything that
turns out to be technically impossible.

## Context

Everything in Mellon is free today and stays free in this slice. There is no
payment provider, no checkout, and no paid-only feature yet — monetization
design (pricing, provider) is explicitly deferred to a future slice. What is
missing is **structure**: a single place where plan-based limits and flags are
defined, enforced on the backend, and mirrored on the frontend, so that when a
future feature needs gating it plugs into an existing seam instead of
inventing one.

The schema is ahead of the code: `User.plan` (`UserPlan` enum, `FREE` |
`PAID`, default `FREE`) already exists in
[apps/backend/prisma/schema.prisma](../../apps/backend/prisma/schema.prisma),
is already returned by `GET /auth/me`
(`apps/backend/src/modules/auth/core/helpers/to-auth-user.helper.ts`), and the
frontend already renders it (`SidebarFooter.tsx`, `AccountSection.tsx` — the
latter has a dead **Upgrade** button). No schema migration is needed.

## Settled decisions

1. **No payments.** No provider, no checkout, no subscription state. Deferred
   to a future slice — the payment provider's model will shape that work.
2. **Plan lives on the User** (`User.plan`, already in schema). Convention,
   fixed now: *personal* limits use the acting user's plan;
   *workspace-scoped* limits use the plan of the workspace **OWNER**. A
   workspace inherits its owner's plan.
3. **Entitlements are static config in `@mellon/shared`** — a
   `plan → entitlements` map versioned in code. The database stores only
   `User.plan`. Backend guards and frontend gating read the same values, so
   they cannot diverge. Changing a limit is a deploy — acceptable at this
   stage. (DB-driven entitlements were considered and rejected.)
4. **Day-1 entitlements** (numbers confirmed):

   | Entitlement               | FREE | PAID | Scope                  |
   | ------------------------- | ---- | ---- | ---------------------- |
   | `maxOwnedWorkspaces`      | 3    | 10   | personal (actor plan)  |
   | `maxMembersPerWorkspace`  | 5    | 20   | workspace (owner plan) |
   | `maxFilesPerWorkspace`    | 500  | 5000 | workspace (owner plan) |

   Member count = current members + pending invitations. Storage limits were
   considered and rejected (aggregation infra not worth it now).
5. **Blocked UI = demand capture.** The dead Upgrade button and every
   limit-reached state open the existing feedback flow (`FeedbackModule`,
   `features/feedback`) pre-filled as paid-plan interest, with honest copy —
   paid plans are not purchasable yet.
6. **Becoming PAID:** dev seed gains a PAID user for testing; production is a
   documented manual SQL update (see Verification). No admin endpoint.
7. **Keep the `PAID` enum value.** Renaming (e.g. to `PRO`) is a migration
   with zero value now; product naming is a Slice-future concern.

## Design

### Shared (`packages/shared`)

New `plans/` domain (follow the existing folder pattern, export via
`src/index.ts`):

- `type PlanEntitlements = { maxOwnedWorkspaces: number; maxMembersPerWorkspace: number; maxFilesPerWorkspace: number }`.
  Numeric limits today; future boolean feature flags are additional fields.
- `PLAN_ENTITLEMENTS: Record<UserPlan, PlanEntitlements>` with the table above.
- `entitlementsForPlan(plan: UserPlan): PlanEntitlements`.
- Error contract: `PLAN_LIMIT_ERROR_CODE = 'PLAN_LIMIT_REACHED'` and
  `type PlanLimitErrorBody = { message: string; code: typeof PLAN_LIMIT_ERROR_CODE; entitlement: keyof PlanEntitlements }`.
- **Remove `MAX_OWNED_WORKSPACES`** (`src/workspaces/constants.ts`) and
  migrate its four usages (backend use-case + `WorkspaceSwitcher.tsx` +
  `WorkspaceSection.tsx`) to the new config.
- `WorkspaceDto` (`src/workspaces/types.ts`) gains
  `entitlements: PlanEntitlements` — resolved server-side from the owner's
  plan, so clients never need to know whose plan applies.

### Backend

**Plan resolution seam.** The `User` table belongs to `AuthModule`. Mirror the
existing `AuthService.findRoleById` with `findPlanById(userId)` and
`findPlansByIds(userIds)` (batched, for workspace list responses).
`WorkspacesService`, `InvitationsService`, and `FilesService` consume these
via their existing module imports — never by joining the `User` table from
another module's repository.

**Enforcement points** (all in existing write use-cases, following the
`deps`-object pattern from
[apps/backend/CONVENTIONS.md](../../apps/backend/CONVENTIONS.md)):

| Use-case | Check |
| -------- | ----- |
| `workspaces/.../write/create-workspace.use-case.ts` | owned count < `maxOwnedWorkspaces` of the **creator's** plan (replaces the hardcoded `MAX_OWNED_WORKSPACES` check already there) |
| `invitations/.../write/invite-member.use-case.ts` | members + pending invitations < `maxMembersPerWorkspace` of the **owner's** plan |
| `files/.../write/create-file.use-case.ts` | workspace file count < `maxFilesPerWorkspace` of the **owner's** plan |
| `files/.../write/duplicate-file.use-case.ts` | same as create-file |
| `files/.../write/duplicate-folder.use-case.ts` | file count **+ subtree file count** must not exceed the limit (batch-aware, checked before copying) |

New `deps` these use-cases need (supplied by their services): plan lookup
(via `AuthService`), `countMembers` / `countPendingInvitations`
(invitations/workspaces repositories), `countFilesInWorkspace` (files
repository). Import (Slice 16) creates files through the same endpoints, so
it is covered without extra work.

**Error shape.** Limit violations throw
`new ForbiddenException({ message, code: PLAN_LIMIT_ERROR_CODE, entitlement })`
— Nest serializes the object into the response body, giving the frontend a
typed discriminator instead of message-string matching. Messages state the
limit and the plan, e.g. `You can own at most 3 workspaces on the free plan.`

**Enforcement is create-time only.** Never retroactive: data that already
exceeds a limit is left untouched; the cap only blocks adding more. Invitation
*accept* is not re-checked (the cap at invite time already bounds it).

**Seed.** Add a PAID user to the idempotent dev seed alongside the existing
multi-user setup.

### Frontend

- **`ApiError`** (`common/api/client.ts`) gains a `code?: string` field parsed
  from the JSON error body, so mutation error handlers can branch on
  `PLAN_LIMIT_REACHED` without string matching.
- **`useEntitlements()` hook** (suggested home: `features/workspaces/hooks/`):
  exposes `{ personal, workspace }` — personal from
  `entitlementsForPlan(user.plan)` (auth me), workspace from the active
  `WorkspaceDto.entitlements`.
- **Gating mirrors every backend block** (the rule of this slice: nothing may
  be clickable that the backend will 403):
  - *Owned workspaces:* `WorkspaceSwitcher.tsx` and `WorkspaceSection.tsx`
    already disable at the cap — switch them from `MAX_OWNED_WORKSPACES` to
    the hook.
  - *Members:* invite UI (workspace settings) disables when members + pending
    invitations reach the limit; both lists are already fetched there.
  - *Files:* new-file / duplicate actions disable at the cap. The tree query
    already loads all workspace files (content omitted since Slice 27), so
    the count comes from the existing cache — no new endpoint.
  - Every disabled-at-cap control gets a tooltip/message stating the limit,
    consistent with existing blocked states (see DESIGN.md patterns).
- **Demand capture.** A small dialog built from design-system primitives:
  honest copy that paid plans are not available yet + optional message,
  submitted through the existing `useSubmitFeedback`
  (`features/feedback/hooks/use-submit-feedback.ts`) tagged as paid-plan
  interest. Triggered from: the AccountSection Upgrade button (currently
  dead) and a "Need more?" affordance on limit-reached states. Also handle
  the fallback path: any mutation failing with `PLAN_LIMIT_REACHED` (race,
  stale cache) shows a toast with the limit message instead of a generic
  error.

### Docs

- Update [docs/ROADMAP.md](../ROADMAP.md) Slice 30 to match this scope
  (payments removed — done in the same session that produced this plan).
- No PUBLIC_ROADMAP change: plans/tiers are not public product surface yet.

## Out of scope

- Payment provider, checkout, subscription state, webhooks.
- Storage/byte limits, seats-based pricing.
- Admin UI or endpoint for changing plans.
- Renaming the `PAID` enum value.
- Retroactive enforcement or downgrade handling.

## Verification

- **Unit:** each enforcement use-case tested with mocked deps — at cap
  (rejects with `PLAN_LIMIT_REACHED` body), below cap (passes), PAID vs FREE
  values, duplicate-folder batch math.
- **E2E (backend):** FREE user creating a 4th workspace gets 403 with
  `code: 'PLAN_LIMIT_REACHED'`; PAID seed user succeeds.
- **Manual (frontend):** as the FREE seed user, hit the workspace cap — the
  create action is disabled with the limit message and the demand-capture
  dialog opens from it; as the PAID seed user the same action is enabled.
  Upgrade button in Account settings opens the dialog and the feedback email
  arrives.
- **Suites:** `pnpm --filter backend test`, `pnpm --filter backend test:e2e`,
  frontend checks per repo scripts.
- **Production plan flip** (documented, manual):
  `UPDATE "User" SET plan = 'PAID' WHERE email = '<email>';`
