# Mellon — Design System Integration

Placeholder spec. Mellon's visual language (dark-first, Linear/Cursor/Notion
inspired) is being designed externally (Claude Design). This documents **where**
it lands so the import later is mechanical. Nothing here is built yet.

## Where things live

| Concern            | Location                              | Notes                                     |
| ------------------ | ------------------------------------- | ----------------------------------------- |
| Design tokens      | `apps/frontend/src/styles/tokens.css` | CSS custom properties, dark-first         |
| Global styles      | `apps/frontend/src/styles/`           | resets, base typography                   |
| UI primitives      | `apps/frontend/src/components/ui/`    | Button, Input, etc. — built on the tokens |
| Feature components | `apps/frontend/src/features/*`        | compose UI primitives                     |

## Token strategy

- Source of truth = CSS custom properties (`--color-bg`, `--space-2`,
  `--radius-md`, `--font-sans`, ...) defined on `:root` in `tokens.css`.
- **Dark-first:** base `:root` is the dark theme; an optional `:root[data-theme='light']`
  block overrides later if a light theme is added.
- Components consume tokens via `var(--token)` — never hardcoded values
  (matches the global "no magic values" rule).
- If the Claude Design export ships a different format (JSON tokens, Tailwind
  config, Style Dictionary), it gets translated into this `tokens.css` contract
  so the app depends on one stable surface.

## Importing from Claude Design

When ready:

1. Drop exported tokens into `tokens.css` (translate to the CSS-var contract).
2. Drop exported component specs/mocks under `src/components/ui/` as real
   components, one file per primitive.
3. Wire `tokens.css` into the app entry (`src/main.tsx` / root stylesheet).
4. Keep mock/reference screenshots (if any) under `docs/design-assets/`
   (git-ignored if large) — not in the app bundle.

## Open decisions (defer until import)

- Styling engine: plain CSS + CSS vars (default) vs CSS Modules vs a runtime
  lib. Tokens-as-CSS-vars keeps all options open.
- Whether UI primitives graduate into a `packages/ui` workspace package (only if
  a second app/surface ever needs them — not for v1).

See [overview.md](overview.md) for product direction.
