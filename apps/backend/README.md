# Mellon — Backend

Run instructions for the NestJS API. For module layout and coding rules see
[CONVENTIONS.md](CONVENTIONS.md); for the broader project see the
[root README](../../README.md).

## Prerequisites

- Node `>=22`, pnpm `9.x`
- A running Postgres reachable via `DATABASE_URL`, plus MinIO for object storage
  (use `pnpm db:up` from the repo root to start both Docker containers)

## Environment

Copy the example file and fill it in. `.env` is never committed.

```bash
cp .env.example .env
```

| Variable               | Required | Default                                        | Notes                                                                            |
| ---------------------- | -------- | ---------------------------------------------- | -------------------------------------------------------------------------------- |
| `DATABASE_URL`         | yes      | —                                              | Postgres connection string (Prisma + runtime)                                    |
| `JWT_SECRET`           | yes      | —                                              | Signing secret for auth tokens                                                   |
| `JWT_EXPIRES_IN`       | no       | `1d`                                           | Token lifetime (e.g. `3600s`, `7d`)                                              |
| `PORT`                 | no       | `3000`                                         | HTTP port                                                                        |
| `S3_ENDPOINT`          | yes*     | —                                              | S3 API URL (`http://localhost:9000` for MinIO)                                   |
| `S3_PUBLIC_ENDPOINT`   | no       | —                                              | Browser-facing S3 URL; set when backend runs in Docker (`http://localhost:9000`) |
| `S3_REGION`            | no       | `us-east-1`                                    | AWS region string                                                                |
| `S3_BUCKET`            | yes*     | —                                              | Bucket name                                                                      |
| `S3_ACCESS_KEY`        | yes*     | —                                              | MinIO/AWS access key                                                             |
| `S3_SECRET_KEY`        | yes*     | —                                              | MinIO/AWS secret key                                                             |
| `S3_FORCE_PATH_STYLE`  | no       | `false`                                        | `true` for MinIO; `false` for AWS S3                                             |
| `FRONTEND_URL`         | yes      | —                                              | SPA origin for OAuth redirects and email links (`http://localhost:5173`)         |
| `GITHUB_CLIENT_ID`     | yes      | —                                              | GitHub OAuth App client ID                                                       |
| `GITHUB_CLIENT_SECRET` | yes      | —                                              | GitHub OAuth App client secret                                                   |
| `GITHUB_CALLBACK_URL`  | no       | `http://localhost:{PORT}/auth/github/callback` | Override when not on localhost                                                   |
| `BREVO_API_KEY`        | yes      | —                                              | Brevo transactional email API key                                                |
| `MAIL_FROM_EMAIL`      | yes      | —                                              | Sender address (must be a verified Brevo sender)                                 |
| `MAIL_FROM_NAME`       | yes      | —                                              | Sender display name                                                              |
| `FEEDBACK_TO_EMAIL`    | yes*     | —                                              | Recipient address for in-app feedback submissions                                |

\* Required for avatar and canvas asset uploads (`S3_*`), or for in-app feedback
(`FEEDBACK_TO_EMAIL`). Copy from `.env.example`.

### GitHub OAuth setup

GitHub → Settings → Developer settings → OAuth Apps → New OAuth App:

- Homepage URL: `http://localhost:5173`
- Authorization callback URL: `http://localhost:3000/auth/github/callback`

Copy the client ID and a generated client secret into `.env` as
`GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET`.

### Brevo (transactional email) setup

Create a free account at [brevo.com](https://www.brevo.com), verify a sender
email address (Settings → Senders — no custom domain needed), then generate an
API key (Settings → SMTP & API → API keys) into `BREVO_API_KEY`. Set
`MAIL_FROM_EMAIL` to the verified sender and `MAIL_FROM_NAME` to the display
name. The free tier allows 300 emails/day. In non-production, generated links
(email change, password reset) are also logged at debug level.

Both the Prisma CLI (via `prisma.config.ts`, which loads `dotenv`) and the
running app read `DATABASE_URL` from this `.env`. For production on managed
Postgres (e.g. Supabase), set pooler URLs in deploy env — see commented examples
in `.env.example`.

## Database & Prisma

Prisma 7 with the `pg` driver adapter. The connection URL lives in `.env` /
`prisma.config.ts` (not in `schema.prisma`). Run from `apps/backend` (or prefix
with `pnpm --filter backend exec` from the repo root):

```bash
pnpm exec prisma generate        # typed client (after install, after schema edits)
pnpm exec prisma migrate dev     # apply migrations + sync schema (development)
pnpm exec prisma migrate deploy  # apply existing migrations (CI / production)
pnpm exec prisma studio          # inspect data in a browser UI
pnpm run seed                    # idempotent seed (from this directory; or `pnpm db:seed` at repo root)
```

A fresh clone needs `prisma generate` + `prisma migrate dev` once before the app
will build and boot.

## Run

```bash
pnpm dev          # nest start --watch (hot reload) — default for development
pnpm start        # nest start (no watch)
pnpm build        # nest build -> dist/
pnpm start:prod   # node dist/main (after build)
```

The API serves on `http://localhost:3000`. Smoke-test it:

```bash
curl http://localhost:3000/health   # { "status": "ok", "db": "up", ... }
```

## Tests

```bash
pnpm test         # unit tests (Jest) — no database needed
pnpm test:watch   # unit tests in watch mode
pnpm test:cov     # unit tests with coverage
pnpm test:e2e     # e2e tests — boot the real app, REQUIRES a running database
```

e2e specs (`*.e2e-spec.ts`) boot the real Nest app against the database and clean
up after themselves. Make sure Postgres is up (`pnpm db:up`) and migrations are
applied before running `pnpm test:e2e`.

## Quality

```bash
pnpm typecheck    # tsc --noEmit
pnpm lint         # eslint --fix
pnpm format       # prettier --write
```
