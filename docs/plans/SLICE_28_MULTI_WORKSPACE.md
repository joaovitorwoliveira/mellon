# Slice 28 · Plan A — Multi-workspace creation (cap 3 per owner)

Let any user own up to **three** workspaces, enforced on the API and surfaced
clearly in the UI. No free/paid split yet (Slice 29) — the cap is a flat `3`
for everyone.

## 1. Current state

- **No API cap.** `POST /workspaces` → `WorkspacesController.create` →
  `WorkspacesService.create` → `createWorkspaceUseCase` creates a workspace +
  owner membership + starter kit with **no ownership-count check**
  (`apps/backend/src/modules/workspaces/core/use-cases/write/create-workspace.use-case.ts`).
- **UI implicitly caps at 1 owned.** `WorkspaceSwitcher` only shows "Create
  workspace" when `!ownsWorkspace` (i.e. you own zero), and only opens its
  dropdown when `hasMany` (> 1 membership)
  (`apps/frontend/src/features/shell/components/sidebar/components/WorkspaceSwitcher.tsx`).
  `OnboardingScreen` lets a user with zero workspaces create one.
  `WorkspaceSection` (Settings › Workspace) lists/switches/leaves but has **no
  create action** (`apps/frontend/src/features/workspaces/components/WorkspaceSection.tsx`).
- `WorkspaceDto` already carries `isOwner: boolean`
  (`packages/shared/src/workspaces/types.ts`), so the frontend can count owned
  workspaces from the existing `useWorkspaces()` list without a new endpoint.

## 2. Key decisions (made — flip if you disagree)

1. **Cap = 3, as a shared constant.** Add `MAX_OWNED_WORKSPACES = 3` to
   `@mellon/shared` so backend enforcement and frontend messaging read the same
   number. Rationale: one source of truth; Slice 29 can later make it
   plan-dependent by replacing the constant with a per-plan lookup.
2. **Count owned by `ownerId`, not memberships.** The cap is on *owned*
   workspaces (`Workspace.ownerId === userId`), not on total memberships — a
   user can still be a MEMBER/GUEST of many workspaces they don't own.
3. **Enforce in the use-case, error = 403 `ForbiddenException`.** Throw a clear,
   actionable message (`You can own at most 3 workspaces.`). 403 reads as "not
   allowed" rather than 409 "conflict" (nothing is duplicated) or 400 (input is
   valid). The frontend surfaces the message verbatim.
4. **No schema/migration change.** `Workspace.ownerId` already exists; we only
   add a `count` query. `User.plan` stays untouched (Slice 29 owns plans).

## 3. Shared (`packages/shared`)

- New `packages/shared/src/workspaces/constants.ts`:
  ```ts
  export const MAX_OWNED_WORKSPACES = 3;
  ```
- Export it from `packages/shared/src/index.ts` (value export, next to the
  workspace type exports).

## 4. Backend (`apps/backend`)

Follow `apps/backend/CONVENTIONS.md` (repository = only Prisma; use-case = pure
fn with explicit `deps`; service wires deps).

1. **Repository** (`workspaces.repository.ts` + `types/index.ts` contract):
   add
   ```ts
   countOwnedByUser(userId: string): Promise<number>;
   // impl: this.prisma.workspace.count({ where: { ownerId: userId } })
   ```
   Add the method to `WorkspaceRepositoryContract` in
   `modules/workspaces/types/index.ts`.
2. **Use-case** (`core/use-cases/write/create-workspace.use-case.ts`):
   - Extend `CreateWorkspaceDeps.repository` to
     `Pick<WorkspaceRepositoryContract, 'createWithOwner' | 'countOwnedByUser'>`.
   - Before creating: `const owned = await deps.repository.countOwnedByUser(input.ownerId);`
     `if (owned >= MAX_OWNED_WORKSPACES) throw new ForbiddenException('You can own at most ' + MAX_OWNED_WORKSPACES + ' workspaces.');`
     (import `MAX_OWNED_WORKSPACES` from `@mellon/shared`).
   - There is a benign TOCTOU race (two parallel creates could both pass the
     check). Acceptable for MVP given a 3-cap and single-user intent; note it
     and move on. (Hardening option: a partial unique index or a serializable
     tx — out of scope here.)
3. **Service** (`workspaces.service.ts`): `create` already passes
   `{ repository: this.repository }` — no change needed since the repository
   now also satisfies `countOwnedByUser`.
4. **Tests** (`core/use-cases/write/tests/create-workspace.use-case.spec.ts`,
   new or existing): mock `countOwnedByUser` to
   - `0`, `1`, `2` → creates, returns `WorkspaceDto` with `role: 'OWNER'`.
   - `3` (== cap) → throws `ForbiddenException`, `createWithOwner` NOT called.
   Optionally add an e2e assertion in the workspaces e2e spec (create 3 then a
   4th → 403).

## 5. Frontend (`apps/frontend`)

Owned count is derived, not fetched: `const ownedCount = (workspaces ?? []).filter((w) => w.isOwner).length;`
compared against `MAX_OWNED_WORKSPACES` from `@mellon/shared`.

1. **`WorkspaceSwitcher.tsx`** (sidebar footer popover):
   - Remove the `!ownsWorkspace` gate on the create action; gate on
     `ownedCount < MAX_OWNED_WORKSPACES` instead.
   - When at the cap, either hide the create row or show it disabled with a
     muted hint `You've reached the limit of 3 workspaces.`
   - Open the dropdown when the user has **≥ 1** workspace OR can create
     (currently `hasMany` = `> 1`), so a single-workspace owner can still reach
     "Create workspace". Keep the single-button behavior (just `goHome()`) only
     when there is exactly one workspace and the user is already at the cap.
   - Surface the create error (403 message) inline near the create form instead
     of swallowing it — currently the mutation error is unused.
2. **`WorkspaceSection.tsx`** (Settings › Workspace) — primary create surface
   per the request ("um espaço nas configurações... 1 de 3 / 2 de 3"):
   - Add a header line to "Your workspaces" showing `You own {ownedCount} of {MAX_OWNED_WORKSPACES} workspaces.`
     (use `text-secondary`, not `text-muted`, since it's required copy).
   - Add a **Create workspace** control: a `Button` that reveals an inline
     `Field` (name) + submit, or a small `ConfirmDialog`-style form. Reuse the
     `useCreateWorkspace()` hook; on success call `setActiveWorkspace(newWs)` +
     `goHome()` (mirror `OnboardingScreen.handleCreate`, incl.
     `setPendingStarterReveal(true)` from `useNavigation` so the starter kit
     reveals).
   - Disable the create control when `ownedCount >= MAX_OWNED_WORKSPACES` and
     show the limit hint. Surface mutation errors with `FormError` + `toast`.
3. **Consistency:** both surfaces read the same derived `ownedCount` and the
   same shared constant — no hardcoded `3` in the frontend.
4. **No new query key / hook needed** — `useWorkspaces()` +
   `useCreateWorkspace()` already exist and invalidate `WORKSPACES_KEY`.

## 6. Acceptance criteria

- A user owning 0/1/2 workspaces can create another; the 4th create attempt is
  rejected by the API with a 403 and a clear message.
- Settings › Workspace shows "You own N of 3 workspaces" and a create control
  that disables at the cap.
- The sidebar `WorkspaceSwitcher` lets a single-workspace owner create a second
  workspace and switch between all of them.
- `MAX_OWNED_WORKSPACES` is the only place the number `3` lives; backend and
  frontend both import it.
- New/updated unit tests pass (`pnpm --filter backend test`); frontend builds.

## 7. Out of scope

- Free vs. paid tiers / per-plan limits (Slice 29).
- Deleting/transferring ownership changes to the cap logic beyond the count.
- Concurrency-hardening the cap (documented TOCTOU note above is enough for MVP).
