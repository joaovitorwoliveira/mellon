# Backend — Module Conventions

How every backend module is organized. Read this before adding a module so the
codebase stays uniform. The reference implementation is `src/modules/auth`.

## Layout

Domain modules live under `src/modules/<name>/`. Shared infrastructure (the
Prisma client, global config) lives at `src/` root and is not a domain module.

```
src/
  modules/
    <name>/
      <name>.module.ts          # Nest module: wires controller, service, repository
      <name>.controller.ts      # HTTP layer only — no business logic
      <name>.controller.spec.ts # unit test
      <name>.service.ts         # declares methods, delegates logic to use-cases
      <name>.service.spec.ts    # unit test
      <name>.repository.ts      # the ONLY file that touches Prisma
      <name>.repository.spec.ts # unit test
      <name>.e2e-spec.ts        # e2e test (co-located, real Nest app + DB)
      dtos/                     # request/response DTOs (class-validator)
        <action>.dto.ts
      types/                    # module-local TS types (not HTTP contracts)
        index.ts
      core/
        use-cases/              # business logic, pure functions
          read/                 # queries — no mutation
            <name>.use-case.ts
            <name>.use-case.spec.ts
          write/                # mutations
            <name>.use-case.ts
            <name>.use-case.spec.ts
        helpers/                # small pure auxiliary functions
          <name>.helper.ts
          <name>.helper.spec.ts
  prisma/                       # shared infra — global PrismaModule + PrismaService
```

## Responsibilities per layer

### Controller

- HTTP only: route, parse/validate input (DTOs), shape the response.
- No business logic, no Prisma. Calls the service and returns its result.
- Auth/guards are applied here via decorators.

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

```ts
// core/use-cases/write/register.use-case.ts
export type RegisterDeps = {
  repository: Pick<AuthRepository, 'findByEmail' | 'create'>;
  hashPassword: (plain: string) => Promise<string>;
};

export async function registerUseCase(
  deps: RegisterDeps,
  input: RegisterDto,
): Promise<AuthUser> {
  const existing = await deps.repository.findByEmail(input.email);
  if (existing) throw new ConflictException('Email already registered');
  const passwordHash = await deps.hashPassword(input.password);
  return deps.repository.create({ email: input.email, passwordHash });
}
```

```ts
// <name>.service.ts — declares the method, imports the use-case logic
@Injectable()
export class AuthService {
  constructor(private readonly repository: AuthRepository) {}

  register(dto: RegisterDto): Promise<AuthUser> {
    return registerUseCase({ repository: this.repository, hashPassword }, dto);
  }
}
```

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

## Testing

- **Unit tests** co-located, `*.spec.ts`, one per controller/service/repository/
  use-case/helper. Use-cases are tested by passing mocked `deps` — no
  `TestingModule` needed. Run: `pnpm --filter backend test`.
- **E2E tests** co-located, `*.e2e-spec.ts`, boot the real Nest app against a
  real database. Run: `pnpm --filter backend test:e2e`.
- The unit runner ignores `*.e2e-spec.ts`; the e2e runner matches only them.

## Rules (inherited from global conventions)

- No `any`. No magic values — name constants. Early returns.
- Errors fail loud with actionable messages; never swallowed.
- Self-documenting names; comments explain _why_.
