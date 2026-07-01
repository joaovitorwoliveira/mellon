# Slice 18 — Auth & Account: Execution Plan

Status: approved for execution. Decisions below were debated and locked with the
project owner on 2026-07-01. Do not re-litigate them; ask only if you hit a
genuine contradiction with the codebase.

## Locked decisions

1. **OAuth provider:** GitHub only for now. Model the data layer generically
   (`OAuthAccount` with a `provider` discriminator) so Google can be added
   later without schema changes.
2. **Email delivery:** Brevo free tier (300 emails/day, transactional API,
   no custom domain needed — single verified sender). Wrap it in an abstracted
   `MailModule` so the provider can be swapped (e.g. Resend + domain) later.
3. **Email change:** allowed for all users, including OAuth-only users (no
   password). Flow: request change → verification link sent to the NEW email →
   click confirms the change. Users with a password must additionally provide
   their current password when requesting the change. OAuth login is bound to
   `providerAccountId`, not email, so changing email never breaks GitHub login.
4. **OAuth account linking:** when a GitHub login returns a verified email that
   matches an existing credentials account, auto-link (create the
   `OAuthAccount` row pointing at the existing user). GitHub only exposes
   verified emails via `/user/emails`, so this is safe.
5. **Workspace roles:** `OWNER` / `MEMBER` / `GUEST` on `WorkspaceMember`.
   - OWNER: everything, including delete/rename workspace and member
     management (matches today's owner-only guards).
   - MEMBER: everything except owner-exclusive actions (matches today's
     member behavior).
   - GUEST: read-only viewer — sees the folder tree and file contents, cannot
     create/edit/move/delete anything, cannot manage members or workspace
     settings. Realtime presence still works.
   - Invitations carry the role (MEMBER or GUEST; OWNER is never invitable).
6. **Workspace switcher:** improve the existing
   `features/shell/.../WorkspaceSwitcher.tsx` (it already lists and switches
   workspaces) — show the user's role per workspace, polish per
   `docs/DESIGN.md`. One owned workspace per user stays the rule for now;
   multi-workspace ownership is out of scope.
7. **Out of scope:** Google OAuth (structure-ready only), multiple owned
   workspaces, email marketing/digests, refresh tokens / session revocation
   (Slice 20 territory).

## Current state (verified 2026-07-01)

- Backend: NestJS modules under `apps/backend/src/modules/{auth,workspaces,invitations,files,folders,realtime}`.
  Modules follow `apps/backend/CONVENTIONS.md` (controller → service →
  use-cases in `core/use-cases/{read,write}` → repository; tests colocated).
- `User.passwordHash` is **required** in `prisma/schema.prisma` — must become
  nullable for OAuth-only users.
- No email infrastructure exists at all. Invitations are in-app only
  (`GET /invitations/me`, accept/decline).
- No email verification, no forgot-password, no OAuth tables.
- `WorkspaceMember` has **no role column**. Owner is implicit via
  `Workspace.ownerId`; `createWithOwner` already creates a membership row for
  the owner. Guards: `WorkspaceMemberGuard` (attaches `isOwner`,
  `isSystemAdmin`) and `RequireOwnerGuard`.
- JWT auth (7d expiry), no global API prefix, backend on `:3000`.
- Frontend routes in `apps/frontend/src/app/App.tsx`: `/login`, `/register`
  (PublicOnlyRoute), `/workspace/*` behind `ProtectedRoute` → `WorkspaceGate`
  → `AppShell`. Auth feature at `features/auth`, workspaces at
  `features/workspaces`. Follow `apps/frontend/CONVENTIONS.md` and
  `docs/DESIGN.md` for any new UI.
- Shared API types live in `packages/shared` — every new contract goes there
  first.

## Phase 0 — Manual prerequisites (PROJECT OWNER, not the agent)

The agent must scaffold `.env.example` entries and clear error messages for
missing config, then pause and ask the owner to complete these:

1. **GitHub OAuth App:** GitHub → Settings → Developer settings → OAuth Apps →
   New OAuth App.
   - Homepage URL: `http://localhost:5173`
   - Authorization callback URL: `http://localhost:3000/auth/github/callback`
   - Copy Client ID + generate Client Secret into `apps/backend/.env` as
     `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET`.
2. **Brevo:** create free account at brevo.com, verify a sender email address
   (single sender, no domain needed), generate an API key → `BREVO_API_KEY`,
   `MAIL_FROM_EMAIL`, `MAIL_FROM_NAME` in `apps/backend/.env`.
3. New env vars to add to `.env.example`: the five above plus
   `FRONTEND_URL="http://localhost:5173"` (used in OAuth redirects and email
   links).

## Phase 1 — Schema & migrations

One Prisma migration (or a small sequence) covering:

- `User.passwordHash` → nullable (`String?`).
- `User.emailVerifiedAt DateTime?` (OAuth signups get it set immediately;
  credential signups keep `null` — this slice does NOT add signup email
  verification, only the field).
- New model `OAuthAccount`: `id`, `provider` (enum `OAuthProvider { GITHUB }`),
  `providerAccountId String`, `userId` FK → User (cascade),
  `@@unique([provider, providerAccountId])`, timestamps.
- New model `EmailChangeRequest` (or a generic `VerificationToken` with a
  `purpose` enum `{ EMAIL_CHANGE, PASSWORD_RESET }` — prefer the generic
  token table, it serves both flows): hashed token (store SHA-256, never the
  raw token), `userId`, `purpose`, `payload` (new email for EMAIL_CHANGE),
  `expiresAt`, `usedAt?`. Single-use, short expiry (1h).
- `WorkspaceRole` enum `{ OWNER, MEMBER, GUEST }`; `WorkspaceMember.role
  WorkspaceRole @default(MEMBER)`. Backfill in the migration:
  `UPDATE "WorkspaceMember" m SET role='OWNER' FROM "Workspace" w WHERE
  m."workspaceId"=w.id AND m."userId"=w."ownerId";`
- `Invitation.role WorkspaceRole @default(MEMBER)` (validate at the API layer
  that OWNER is rejected).
- Mirror every new/changed contract type in `packages/shared`.

## Phase 2 — MailModule (backend)

- New `modules/mail` (or `src/mail` alongside `storage` — match how `storage`
  is placed, since it's infrastructure, not a domain module).
- `MailService` with a provider-agnostic contract:
  `send({ to, subject, html, text })`. Brevo adapter via its REST API
  (`https://api.brevo.com/v3/smtp/email`, header `api-key`). No SDK needed —
  plain `fetch` keeps the dependency surface small.
- Fail loudly on missing config at boot (config validation), and surface Brevo
  API errors with actionable messages. Never swallow errors.
- Minimal templates as TS functions returning `{ subject, html, text }`:
  `emailChangeVerification(link)`, `passwordReset(link)`. Keep styling
  minimal/inline; no template engine.
- Dev note: log the generated link at debug level in non-production so flows
  are testable without checking an inbox.

## Phase 3 — GitHub OAuth (backend)

Extend `modules/auth` (new use-cases, no new module):

- `GET /auth/github` → 302 to
  `https://github.com/login/oauth/authorize?client_id=...&redirect_uri=...&scope=read:user user:email&state=<random>`.
  Persist `state` in a short-lived signed cookie (httpOnly) and verify it on
  callback — reject mismatches.
- `GET /auth/github/callback?code&state` →
  1. verify state;
  2. exchange code at `https://github.com/login/oauth/access_token`
     (Accept: application/json);
  3. fetch `GET https://api.github.com/user` and
     `GET https://api.github.com/user/emails`; pick the primary+verified
     email; if no verified email, fail with a clear error redirect;
  4. resolve user: existing `OAuthAccount` → login; else existing user by
     email → auto-link (create `OAuthAccount`); else create user
     (`passwordHash: null`, `emailVerifiedAt: now`, name/avatar from GitHub
     profile if easy — avatar optional, skip if it complicates);
  5. issue the same JWT as credentials login and redirect to
     `${FRONTEND_URL}/auth/callback#token=<jwt>` (fragment, not query, so the
     token never hits server logs). On failure redirect to
     `${FRONTEND_URL}/login?error=oauth_failed`.
- No Passport strategy needed — two fetches; keep it a plain use-case
  (`oauth-github.use-case.ts`) with tests mocking the GitHub HTTP calls.
- `GET /auth/me` response gains `hasPassword: boolean` and
  `oauthProviders: string[]` so the frontend can adapt the account UI.

## Phase 4 — Account flows (backend)

All in `modules/auth`:

- **Email change:**
  - `POST /auth/me/email-change` `{ newEmail, currentPassword? }` —
    `currentPassword` required iff the user has a password. Validate new email
    not already taken. Create verification token, send link
    `${FRONTEND_URL}/verify-email-change?token=...` to the NEW address.
    Respond 204 regardless of… no — this is authenticated, so return explicit
    errors (email taken, wrong password).
  - `POST /auth/email-change/confirm` `{ token }` (public) — validate token
    (hash match, not expired, not used, purpose EMAIL_CHANGE), re-check email
    uniqueness, update `User.email`, set `emailVerifiedAt`, mark token used.
- **Forgot password:**
  - `POST /auth/forgot-password` `{ email }` (public) — always 204 (no user
    enumeration). If the user exists AND has a password, send reset link
    `${FRONTEND_URL}/reset-password?token=...`. If the user is OAuth-only,
    send an email saying "this account uses GitHub sign-in" instead of a
    reset link.
  - `POST /auth/reset-password` `{ token, newPassword }` (public) — validate
    token (purpose PASSWORD_RESET), set new `passwordHash`, mark used.
- **Set password (OAuth-only users):** `PATCH /auth/me` already exists —
  add `POST /auth/me/password` `{ currentPassword?, newPassword }`:
  `currentPassword` required iff `hasPassword`. Lets OAuth users add a
  password (and covers password change for settings).
- Login use-case: user with `passwordHash: null` attempting credentials login
  gets a clear 401 message ("this account uses GitHub sign-in").
- Basic rate limiting on the public token endpoints
  (`@nestjs/throttler`) — forgot-password and confirm endpoints especially.

## Phase 5 — Workspace roles (backend)

- `WorkspaceMemberGuard`: attach `role` to the request's workspace context
  (keep `isOwner` as derived `role === 'OWNER'` for compatibility, or migrate
  its consumers — check usages and pick the smaller diff).
- New `RequireWorkspaceWriteGuard` (or a `@MinimumRole('MEMBER')` decorator +
  guard — prefer the decorator, it reads better and covers future cases):
  applied to every mutating endpoint in `files`, `folders` (create, update,
  move, delete, content save, canvas asset presign/confirm). GUEST passes
  member checks (read) but fails write checks with 403.
- Invitations: `role` in the create-invitation DTO (MEMBER | GUEST, reject
  OWNER); accept flow writes the role onto the new `WorkspaceMember`.
  Only OWNER can invite (verify current guard; if members can invite today,
  restrict to OWNER — matches the locked role matrix).
- Member management responses (`GET :id/members`) include each member's role.
- Realtime: GUEST connects and receives events/presence normally; server-side
  mutation events are already produced by REST mutations, so blocking REST
  writes is sufficient — but verify the socket gateway has no direct mutation
  handlers; if it does, enforce the role there too.
- Tests: role matrix tests per guard + at least one 403 test per mutating
  endpoint group.

## Phase 6 — Frontend: session UX

- **`/auth/callback` route** (public): reads `#token` from the fragment,
  stores it via the existing auth store, clears the fragment, redirects to
  `/workspace`. Handles `?error=` by bouncing to `/login` with a toast.
- **Login screen:** add "Continue with GitHub" button (full-width, above the
  credentials form, divider "or") → plain `window.location.href =
  ${API_URL}/auth/github`. Add "Forgot password?" link.
- **Register screen:** same GitHub button.
- **Forgot/reset password screens:** `/forgot-password` (email form → generic
  "check your inbox" state) and `/reset-password?token=` (new password form →
  success → login). Both under `PublicOnlyRoute`.
- **Verify email change:** `/verify-email-change?token=` — fires confirm on
  mount, shows success/error, links back into the app.
- Follow `docs/DESIGN.md` tokens/components for all new screens; reuse the
  existing Login/Register form components and styles.

## Phase 7 — Frontend: account settings

In the existing Settings account section (`features/shell/.../settings`):

- **Email row:** current email + "Change email" → dialog asking new email
  (+ current password when `hasPassword`). After submit: "verification link
  sent to <new email>" state.
- **Password section:** if `hasPassword` → change-password form; if OAuth-only
  → "Set a password" form (no current password field). Driven by
  `hasPassword` from `/auth/me`.
- **Connected accounts:** read-only list showing GitHub linked/not-linked
  (from `oauthProviders`). Linking from settings is nice-to-have; skip unless
  trivial (the OAuth flow already auto-links by email).
- Display name + plan visibility: verify what settings already shows (roadmap
  says profile image shipped in Slice 13); fill gaps only.

## Phase 8 — Frontend: workspace switcher & roles

- **Switcher:** show role label per workspace (Owner / Member / Guest) in the
  dropdown and in the header block (it currently shows Owner/Member from
  `isOwner`). Keep the existing open/close interaction; improve styling per
  DESIGN.md. Add a "Create workspace" entry ONLY if the user owns no
  workspace (one-owned-workspace rule).
- **Invite dialog** (`MembersSection`): role picker (Member | Guest) with
  short descriptions; members list shows each member's role.
- **Guest read-only UI:** derive `canEdit` from the active workspace's role
  (extend the workspace type in `packages/shared` and the store). When GUEST:
  hide/disable new file/folder buttons, rename/move/delete context-menu
  items, editor goes read-only (markdown/txt editors read-only mode;
  Excalidraw `viewModeEnabled`), import/drag-drop disabled, members section
  read-only. Server already enforces; UI must not offer dead-end actions.

## Phase 9 — Docs & wrap-up

- Update `docs/ROADMAP.md` slice 18 status; two-line completed entry when done.
- Update `docs/ARCHITECTURE.md`: auth section (OAuth flow, mail module,
  verification tokens), workspace role matrix.
- `.env.example` entries (Phase 0 list) committed.
- README env setup notes for GitHub OAuth + Brevo.

## Execution notes for the agent

- Work in phase order; phases 2–5 (backend) can be verified with tests before
  any frontend work. Run the backend test suite after each phase.
- Read `apps/backend/CONVENTIONS.md` and `apps/frontend/CONVENTIONS.md` before
  writing code; match existing use-case/repository/test patterns exactly.
- Every cross-boundary type goes through `packages/shared`.
- No `any`, no swallowed errors, no comments explaining what code does.
- Phase 0 blocks live verification of OAuth and email — implement with config
  validation + clear boot errors, and flag to the owner when their manual
  steps become the blocker. Everything else is testable with mocks.
- Suggested checkpoints for the owner to review: after Phase 1 (schema),
  after Phase 5 (backend complete), after Phase 8 (UI complete).
