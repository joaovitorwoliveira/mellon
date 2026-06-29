# Mellon — Workspaces & Membership (Slice 6)

Working spec for the multi-tenant reshape. **Temporary** — delete this file once
the slice ships and fold the final model into [data-model.md](data-model.md) and
the boundaries into [architecture.md](architecture.md).

## Goal

A **workspace** becomes the tenant that owns the tree. Every workspace has an
**owner** (its creator); other people join as **members** via invitation. A seed
boots a ready-to-use workspace under a dev superuser.

Confirmed decisions (2026-06-29):

1. **Shared workspace tree** — all members see/edit the same folders/files.
   Scope every tree query by `workspaceId`; keep `createdById` for attribution.
   `ownerId` on Folder/File is removed.
2. **Workspace context via `X-Workspace-Id` header + guard** — JWT stays
   `{ userId }`. A `WorkspaceMemberGuard` reads the header, verifies membership,
   and attaches `{ workspaceId, isOwner, isSystemAdmin }` to the request.
   Switching workspace needs no token re-issue.
3. **Two-step onboarding** — register creates the `User` only. A post-auth gate
   forces users with no membership to create a workspace (becoming its owner) or
   accept a pending invite.
4. **Invite by email, pending until register** — an invite targets an email.
   Existing users see it in notifications immediately; unknown emails stay
   `PENDING` and surface right after they register with that email. Accepting
   grants plain **membership** (no role choice).

## Roles, ownership & tiers

Three distinct actor kinds — do not conflate them:

- **Workspace owner** (`Workspace.ownerId`) — the user who created the workspace.
  Manages it (rename/delete, invite, remove members) and, **in the future, gets
  owner-exclusive features**. Every workspace has exactly one owner. Transfer of
  ownership is deferred.
- **Member** (`WorkspaceMember`) — anyone in the workspace, including the owner.
  Members get full read/write access to the shared tree. Invitations create
  members; **this is the only actor the app creates at runtime.**
- **System admin** (`User.role = ADMIN`) — a **dev/superuser account, created
  only by the seed.** Bypasses workspace authorization so it can see and do
  everything without limits (now and as future restrictions land). Not creatable
  through the app. Think "internal/dev god-mode", not a per-workspace role.

**Plans / tiers** (`User.plan = FREE | PAID`) — created now, default `FREE`, but
**not yet enforced**. Future: some features become PAID-only. The field exists so
the model is ready; gating logic comes later. _Open: whether paid features key off
the acting user's plan or the workspace owner's plan — decide when gating lands._

## Data model

### User (additions)

Existing `User` (id, email, passwordHash, timestamps) gains:

| Field | Type | Notes                                            |
| ----- | ---- | ------------------------------------------------ |
| role  | enum | `USER` \| `ADMIN`. Default `USER`. ADMIN = seed-only dev superuser |
| plan  | enum | `FREE` \| `PAID`. Default `FREE`. Not enforced yet |

### Workspace

| Field     | Type        | Notes                              |
| --------- | ----------- | ---------------------------------- |
| id        | uuid PK     |                                    |
| name      | text        |                                    |
| ownerId   | uuid FK     | → User.id. The creator/owner       |
| createdAt | timestamptz |                                    |
| updatedAt | timestamptz |                                    |

### WorkspaceMember (join: user ↔ workspace)

| Field       | Type        | Notes                       |
| ----------- | ----------- | --------------------------- |
| id          | uuid PK     |                             |
| workspaceId | uuid FK     | → Workspace.id, cascade     |
| userId      | uuid FK     | → User.id, cascade          |
| createdAt   | timestamptz |                             |

Unique `(workspaceId, userId)`. Index `(userId)`. No per-workspace role column —
"owner" is derived from `Workspace.ownerId`; everyone else is a plain member. The
owner also has a membership row. (A per-workspace role can be reintroduced later
if multiple managers are needed.)

### Invitation

| Field       | Type        | Notes                                          |
| ----------- | ----------- | ---------------------------------------------- |
| id          | uuid PK     |                                                |
| workspaceId | uuid FK     | → Workspace.id, cascade                        |
| email       | text        | lowercased; may not yet have a `User`          |
| status      | enum        | `PENDING` \| `ACCEPTED` \| `DECLINED` \| `REVOKED` |
| invitedById | uuid FK     | → User.id                                      |
| createdAt   | timestamptz |                                                |
| respondedAt | timestamptz?| set on accept/decline                          |

Unique partial index: one `PENDING` invite per `(workspaceId, email)`. Index
`(email, status)` for the notifications lookup. No `role` — accepting grants
plain membership.

### Folder / File reshape

Both lose `ownerId` and gain workspace scope + attribution:

| Change                | Folder          | File            |
| --------------------- | --------------- | --------------- |
| remove                | `ownerId`       | `ownerId`       |
| add `workspaceId` FK  | → Workspace, cascade | → Workspace, cascade |
| add `createdById` FK  | → User (attribution) | → User (attribution) |

New indexes: `(workspaceId, parentId)` / `(workspaceId, folderId)`. The recursive
CTE in [data-model.md](data-model.md) swaps its `"ownerId" = $2` predicate for
`"workspaceId" = $2`.

### Relations

```
User 1───* WorkspaceMember *───1 Workspace     (membership)
User 1───1* Workspace (ownerId)                (owner = creator)
User 1───* Invitation (invitedById)
Workspace 1───* Invitation
Workspace 1───* Folder        (workspaceId)
Workspace 1───* File          (workspaceId)
User 1───* Folder/File        (createdById, attribution only)
```

## Workspace context & authorization

- Tree/content requests carry `X-Workspace-Id: <uuid>`.
- `WorkspaceMemberGuard` (after `JwtAuthGuard`): loads the membership for
  `(req.user.userId, header)`. Missing → 403 (unless the user is a system admin).
  Attaches `req.workspace = { workspaceId, isOwner, isSystemAdmin }`.
- `@CurrentWorkspace()` exposes it. `@RequireOwner()` (a second guard) gates
  owner-only routes and **passes when `isOwner || isSystemAdmin`**.
- System admin (`User.role = ADMIN`) bypasses both the membership and owner
  checks — implement the bypass now; the future "unlimited" perks attach to this
  flag and to `isOwner` later.
- `FoldersService` / `FilesService` take `workspaceId` from the request context
  instead of `ownerId` from the JWT. The repositories swap the scoping column.

## API surface

Workspace + membership (`/workspaces/*`, `JwtAuthGuard`):

| Method | Route                                | Who          | Purpose                          |
| ------ | ------------------------------------ | ------------ | -------------------------------- |
| POST   | `/workspaces`                        | any auth     | create workspace, caller = owner |
| GET    | `/workspaces`                        | member       | list my workspaces (+ am I owner)|
| GET    | `/workspaces/:id`                    | member       | workspace detail                 |
| PATCH  | `/workspaces/:id`                    | owner        | rename                           |
| DELETE | `/workspaces/:id`                    | owner        | delete workspace (cascades)      |
| GET    | `/workspaces/:id/members`            | member       | list members (owner flagged)     |
| DELETE | `/workspaces/:id/members/:userId`    | owner        | remove member (owner cannot self-remove) |

Invitations (`/invitations/*` + nested):

| Method | Route                                | Who      | Purpose                            |
| ------ | ------------------------------------ | -------- | ---------------------------------- |
| POST   | `/workspaces/:id/invitations`        | owner    | invite an email (grants membership)|
| GET    | `/workspaces/:id/invitations`        | owner    | list a workspace's invites         |
| DELETE | `/workspaces/:id/invitations/:invId` | owner    | revoke a pending invite            |
| GET    | `/invitations/me`                    | any auth | my pending invites (notifications) |
| POST   | `/invitations/:invId/accept`         | any auth | accept → creates membership        |
| POST   | `/invitations/:invId/decline`        | any auth | decline                            |

`/invitations/me` matches on the caller's email and `PENDING` status. "owner"
routes also pass for a system admin.

## Onboarding flow

1. `POST /auth/register` → `User` (`role=USER`, `plan=FREE`, no membership).
   `AuthResponse` unchanged.
2. Frontend gate: `GET /workspaces` empty?
   - Show onboarding screen with two paths:
     - **Create workspace** → `POST /workspaces` (caller becomes owner + member).
     - **Accept invite** → `GET /invitations/me`, then accept one.
3. After either, an active workspace is selected and the shell loads its tree.

A matching `PENDING` invite is auto-surfaced on the onboarding screen so an
invited new user lands straight on "accept".

## Notifications

Scope for this slice = **invitations only**, surfaced in a notifications panel
(bell/tab) driven by `GET /invitations/me`. A generic notification framework is
out of scope; revisit if more notification types appear.

## Seed

A `prisma/seed.ts` (run via `pnpm --filter backend seed`), idempotent, that:

- Creates a **system admin** `User` (`role=ADMIN`, `plan=PAID`) with **fixed dev
  credentials printed to the console** on run (e.g. `admin@mellon.dev` / a known
  dev password).
- Creates one `Workspace` owned by that user (owner + member).
- Seeds a few folders and one file of each type (`MARKDOWN`, `TEXT`, `CANVAS`)
  with valid `content`.
- Optionally a second `FREE` `USER` member + a `PENDING` invitation to demo the
  flow.

Exact credential values decided at implementation; the seed logs them.

## Shared contracts (`@mellon/shared`)

Add: `UserRole` (`USER`|`ADMIN`), `UserPlan` (`FREE`|`PAID`), `Workspace` (with
`ownerId`), `WorkspaceMember` (with embedded user summary + `isOwner`),
`Invitation`, `InvitationStatus`, and requests `CreateWorkspaceRequest`,
`UpdateWorkspaceRequest`, `InviteMemberRequest` (email only). `AuthUser` gains
`role` + `plan`. `FolderDto` / `FileDto` already omit `ownerId`, so their shapes
are unaffected.

## Frontend

- **Rename** the existing shell feature `features/workspace/` →
  `features/shell/` (it's the editor surface, not the tenant). Frees the name for
  the tenant feature.
- New feature `features/workspaces/` (tenant): create, list/switch, members
  (list + remove + invite), invitations/notifications panel, onboarding gate.
- `common/api/active-workspace.ts` — holds the active workspace id in
  localStorage (mirrors the `auth-token.ts` pattern); `client.ts` injects
  `X-Workspace-Id` from it, so `common/` never imports a feature.
- A workspace switcher in the shell; selecting one updates the active id and
  invalidates tree queries. No role UI — only owner-vs-member affordances.

## Sub-slices (build order)

Each independently shippable.

1. **6a — Schema + context:** `User.role` + `User.plan` enums; `Workspace`
   (`ownerId`), `WorkspaceMember` (no role), `Invitation` (+ status enum);
   reshape `Folder`/`File` (`workspaceId` + `createdById`, drop `ownerId`);
   migration. `WorkspaceMemberGuard` + `@CurrentWorkspace` + `@RequireOwner`
   (with system-admin bypass). Re-scope Folders/Files repositories by
   `workspaceId`.
2. **6b — Workspaces API:** create/list/get/rename/delete + members
   (list/remove). Shared contracts.
3. **6c — Invitations API:** invite/list/revoke + `/invitations/me`/accept/decline.
4. **6d — Seed:** idempotent seed with printed creds + sample tree.
5. **6e — Frontend onboarding + switcher:** rename shell → `features/shell/`,
   active-workspace header plumbing, onboarding gate (create/join), switcher.
6. **6f — Frontend members + notifications:** members management UI, invite form,
   notifications panel (accept/decline).

## Open defaults (flagged, not blocking)

- **Member access:** members get full CRUD on folders/files/content. (Owner-only
  vs member-writable content is not differentiated this slice.)
- **Plan gating:** `plan` field created, default `FREE`, **not enforced**;
  per-user vs owner-plan granularity decided when gating lands.
- **System admin perks:** the bypass is implemented now; the concrete "unlimited"
  capabilities are defined as future restrictions appear.
- **Owner lifecycle:** owner cannot leave/be removed; ownership transfer deferred.
- **Email delivery:** deferred; invites are in-app only this slice.
