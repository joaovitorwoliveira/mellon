# Backend — Module Conventions

How every backend module is organized. Read this before adding a module so the
codebase stays uniform. The reference implementation is `src/modules/auth`.

## Layout

Domain modules live under `src/modules/<name>/`. Shared infrastructure (the
Prisma client, the object storage client, the mail client, global config)
lives at `src/` root and is not a domain module — it has no tables and no
domain rules, only swappable, env-configured access to something outside the
app (`src/prisma/`, `src/storage/`, `src/mail/`).

```
src/
  modules/
    <name>/
      <name>.module.ts          # Nest module: wires controller, service, repository
      <name>.controller.ts      # HTTP layer only — no business logic
      <name>.service.ts         # declares methods, delegates logic to use-cases
      <name>.repository.ts      # the ONLY file that touches Prisma
      dtos/                     # request/response DTOs (class-validator)
        <action>.dto.ts
      types/                    # module-local TS types (not HTTP contracts)
        index.ts
      tests/                    # top-level module tests (controller/service/
        <name>.controller.spec.ts #   repository unit specs + the e2e spec)
        <name>.service.spec.ts
        <name>.repository.spec.ts
        <name>.e2e-spec.ts      # e2e test (real Nest app + DB)
      core/
        use-cases/              # business logic, pure functions
          read/                 # queries — no mutation
            <name>.use-case.ts
            tests/
              <name>.use-case.spec.ts
          write/                # mutations
            <name>.use-case.ts
            tests/
              <name>.use-case.spec.ts
        helpers/                # small pure auxiliary functions
          <name>.helper.ts
          tests/
            <name>.helper.spec.ts
  prisma/                       # shared infra — global PrismaModule + PrismaService
```

`StorageModule` (`src/storage/`) is infra with no Prisma table: it
exports `StorageService` for presigned S3 operations. `AuthModule` and
`FilesModule` import it for avatar and canvas asset uploads.

`MailModule` (`src/mail/`) is the same kind of infra: it exports `MailService`
with a provider-agnostic `send({ to, subject, html, text })` contract backed by
a Brevo adapter (`core/adapters/`). `AuthModule` imports it for email change
verification and password reset flows. **Email HTML** is built in
`packages/shared/src/mail/` (templates + layout), not inline in use-cases.

`RealtimeModule` (`src/modules/realtime/`) is the same kind of infra module:
no Prisma table, just a `socket.io` gateway (JWT-authenticated handshake,
workspace rooms plus canvas file rooms / in-memory `CanvasSessionStore`)
behind `RealtimeService`. `FilesModule` and `FoldersModule` import it and
inject `RealtimeService` to broadcast mutation events after a write succeeds
— see "Realtime events" below. Canvas live commits go through the gateway
session path rather than competing client `PATCH`es.

## Responsibilities per layer

### Controller

- HTTP only: route, parse/validate input (DTOs), shape the response.
- No business logic, no Prisma. Calls the service and returns its result.
- Auth/guards are applied here via decorators.
- **Streaming exception:** `AssistantController` `POST /assistant/messages`
  writes an SSE `text/event-stream` body via `@Res()` instead of returning a
  DTO. The use-case still owns the logic; the controller only forwards events
  and handles abort on client disconnect.

### Service

- Public surface of the module. **Declares the methods**; each method
  **delegates to a use-case** for its logic.
- Injects the repository (and any other module's service it depends on) and
  passes them as dependencies into the use-case call.
- A trivial pass-through (e.g. `findById` that only forwards to the repository
  with no logic) may call the repository directly — a use-case is for
  orchestration/business logic, not ceremony.

### Repository

- The **only** file allowed to import/use `PrismaService`.
- Thin data-access methods (`create`, `findByEmail`, `update`, ...). No business
  rules. Returns Prisma rows or `null`.
- Swapping persistence never reaches past this file.

### Use-cases (`core/use-cases`)

- **Pure functions.** Signature: `useCase(deps, input) => Promise<Result>`.
- `deps` is an explicit object of everything the logic needs (repository,
  helpers, token signer, ...). No Nest DI inside a use-case — this is what makes
  them trivially unit-testable (pass mocked deps, assert).
- Split by intent: `read/` for queries, `write/` for mutations.
- One use-case per file, named `<action>.use-case.ts`.

`core/use-cases/write/register.use-case.ts`:

```ts
export type RegisterDeps = {
  repository: Pick<AuthRepository, 'findByEmail' | 'create'>;
  hashPassword: (plain: string) => Promise<string>;
};

export async function registerUseCase(deps: RegisterDeps, input: RegisterDto): Promise<AuthUser> {
  const existing = await deps.repository.findByEmail(input.email);
  if (existing) throw new ConflictException('Email already registered');
  const passwordHash = await deps.hashPassword(input.password);
  return deps.repository.create({ email: input.email, passwordHash });
}
```

The service declares the method and imports the use-case logic:

```ts
@Injectable()
export class AuthService {
  constructor(private readonly repository: AuthRepository) {}

  register(dto: RegisterDto): Promise<AuthUser> {
    return registerUseCase({ repository: this.repository, hashPassword }, dto);
  }
}
```

### Realtime events

Write use-cases whose module owns tree/content mutations (`FilesModule`,
`FoldersModule`) take an optional `emitEvent?: (event: WorkspaceEvent) =>
void` in `deps`, called once the write has actually persisted:

```ts
export type CreateFileDeps = {
  repository: Pick<FileRepositoryContract, 'create'>;
  getFolder: (workspaceId: string, id: string) => Promise<FolderDto>;
  emitEvent?: (event: WorkspaceEvent) => void;
};

export async function createFileUseCase(deps: CreateFileDeps, input: CreateFileInput) {
  const file = await deps.repository.create({/* ... */});
  deps.emitEvent?.({
    type: 'file.created',
    workspaceId: input.workspaceId,
    fileId: file.id,
    actorUserId: input.createdById,
  });
  return toFileWithContentDto(file);
}
```

The service supplies `emitEvent` by closing over `RealtimeService`:

```ts
private readonly emitEvent =
  (workspaceId: string, excludeSocketId?: string) =>
  (event: WorkspaceEvent): void => {
    this.realtime.emitToWorkspace(workspaceId, event, excludeSocketId);
  };
```

`excludeSocketId` comes from the `X-Socket-Id` header (`SocketId` decorator,
`src/modules/auth/socket-id.decorator.ts`) the frontend sends with its active
socket id, so the client that performed the mutation doesn't get its own
event echoed back — it already applied the change locally via the mutation's
own response. Optional (`?`) keeps every use-case unit-testable without a
real `RealtimeService` — omit `emitEvent` in tests that don't assert on it.

### Helpers (`core/helpers`)

- Small **pure** auxiliary functions with no Nest/Prisma coupling
  (hashing, token formatting, mappers). One concern per file.

### DTOs (`dtos/`)

- Request/response shapes validated with `class-validator` decorators.
- DTOs that cross the wire **implement the contract types from
  `@mellon/shared`** so frontend and backend share one source of truth. The DTO
  adds validation; `@mellon/shared` owns the shape.

### Types (`types/`)

- Module-local TS types that are **not** HTTP contracts (internal records,
  dependency shapes). Cross-boundary contracts go in `@mellon/shared`.

## Cross-module dependencies

A module owns its domain — its tables, its rows, its rules. Modules talk to each
other through narrow, explicit seams, never by reaching into each other's
internals. This keeps domains swappable and the dependency graph readable as the
API surface grows.

### Rules

1. **A module's public surface is its service.** When module B needs something
   from module A, it depends on `AService` via Nest DI: A `exports` the service,
   B `imports: [AModule]` and injects `AService`. The service is the contract;
   everything behind it is private.
2. **Never import another module's repository or its Prisma rows.** Data access
   is private to the owning module — the repository and `PrismaService` stay
   behind that module's service. Crossing this line couples you to another
   domain's storage shape.
3. **A repository and its use-cases touch only their own domain's tables.** A
   write that belongs to another domain is performed by _that_ domain's service.
   `InvitationsService` does not write `WorkspaceMember`; it asks
   `WorkspacesService` to add the member. One table has exactly one module that
   mutates it.
4. **Shared cross-cutting pieces are exported deliberately.** Guards, decorators,
   and contract types meant for reuse (`JwtAuthGuard`, `AuthenticatedUser`,
   `WorkspaceMemberGuard`, `RequireWorkspaceWriteGuard`) are the intended
   seams — import them from the module that exports them, not by deep-pathing
   into private files.
5. **No circular module dependencies.** If A and B each need the other, the
   shared concept belongs in a third module both depend on, or as a contract in
   `@mellon/shared`. Nest will surface the cycle at boot — treat it as a design
   smell, not a `forwardRef` to paper over.

### Example — invitation accepts, membership is a workspace concern

```ts
// workspaces.module.ts — expose the service as the public surface
@Module({
  providers: [WorkspacesService, WorkspacesRepository],
  exports: [WorkspacesService],
})
export class WorkspacesModule {}

// invitations.module.ts — depend on the service, not the repository
@Module({
  imports: [WorkspacesModule],
  providers: [InvitationsService, InvitationsRepository],
})
export class InvitationsModule {}
```

The accept use-case mutates only invitation rows; adding the member is delegated
to the workspace domain via its service:

```ts
export type AcceptInvitationDeps = {
  repository: Pick<InvitationRepositoryContract, 'findById' | 'updateStatus'>;
  addWorkspaceMember: (workspaceId: string, userId: string) => Promise<void>;
};
```

`InvitationsService` supplies `addWorkspaceMember` by forwarding to
`WorkspacesService.addMember` — so `WorkspaceMember` is still written only by the
workspaces module.

## Testing

- Every folder that holds tests keeps them in a `tests/` subfolder beside the
  source — never loose next to the files they cover:
  - module root: `tests/` holds the controller/service/repository unit specs
    plus the `*.e2e-spec.ts`.
  - `core/use-cases/read/`, `core/use-cases/write/`, `core/helpers/`: each has
    its own `tests/` holding that folder's `*.spec.ts`.
- Use-cases are tested by passing mocked `deps` — no `TestingModule` needed.
- Runners: `pnpm --filter backend test` (unit, ignores `*.e2e-spec.ts`) and
  `pnpm --filter backend test:e2e` (matches only `*.e2e-spec.ts`). Both recurse,
  so file location does not affect discovery.
- The unit runner ignores `*.e2e-spec.ts`; the e2e runner matches only them.

## Internationalization

- **Request locale** — `src/common/decorators/request-locale.decorator.ts` reads
  `Accept-Language` (sent by the frontend from user prefs) and resolves to
  `en` or `pt-BR` via `resolveLocale` (`src/common/helpers/resolve-locale.helper.ts`).
  Inject `@RequestLocale() locale: Locale` on controller actions that trigger
  localized side effects.
- **Transactional email** — templates live in `packages/shared/src/mail/templates/`.
  Each template function takes an optional `locale` and passes it to `renderEmail`
  (heading, body, and footer are all locale-aware). Use-cases call the template
  with the request locale; `MailService` only sends the rendered `subject` /
  `html` / `text`. Preview catalog: `EMAIL_PREVIEWS` in `packages/shared/src/mail/preview.ts`
  (surfaced in Settings → Design system → Emails, admin only).
- **Locale-sensitive writes** — e.g. `createWorkspace` applies a localized starter
  kit (`getWorkspaceStarterKit(locale)` in the workspaces starter-kit module).
  Pattern: thread `locale` from controller → service → use-case → repository.
  Assistant file-created notices and materialize / diagram naming also take
  `@RequestLocale()` so generated copy matches the user's UI locale.

Loanword rules for **frontend** UI copy are documented in
[../frontend/CONVENTIONS.md](../frontend/CONVENTIONS.md) (pt-BR catalog). Email
templates follow the same spirit: product terms like _workspace_ stay English in
pt-BR body copy.

## Rules (inherited from global conventions)

- No `any`. No magic values — name constants. Early returns.
- Errors fail loud with actionable messages; never swallowed.
- **No comments in code.** Names, types, and tests are the documentation. If a
  piece of code needs a comment to be understood, rename or restructure it
  instead. (Functional directives like `eslint-disable` are not comments in this
  sense and may stay when genuinely required.)
