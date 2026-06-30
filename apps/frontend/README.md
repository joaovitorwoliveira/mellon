# Mellon — Frontend

Run instructions for the Vite + React SPA. For feature layout and coding rules
see [CONVENTIONS.md](CONVENTIONS.md); for the broader project see the
[root README](../../README.md).

## Prerequisites

- Node `>=22`, pnpm `9.x`
- The backend running on `http://localhost:3000` (see
  [../backend/README.md](../backend/README.md)) — the SPA talks to its REST API.

## Run

Run from `apps/frontend` (or use `pnpm dev` at the repo root to start the whole
stack at once):

```bash
pnpm dev        # vite dev server with HMR -> http://localhost:5173
pnpm build      # tsc -b && vite build -> dist/
pnpm preview    # serve the production build locally
```

The SPA calls the backend directly at `http://localhost:3000` (override with the
`VITE_API_URL` env var). Make sure the backend is up before logging in.

## Quality

```bash
pnpm typecheck   # tsc -b
pnpm lint        # eslint --fix
pnpm lint:check  # eslint (no fix)
```
