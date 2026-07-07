---
name: Mellon
description: Dark-first knowledge workspace UI — neutral surfaces, one swappable accent, zero decoration.
colors:
  bg-base: "#0a0b0d"
  bg-surface: "#0f1113"
  bg-elevated: "#16181c"
  bg-overlay: "#1b1e23"
  border-subtle: "#1c1f24"
  border-default: "#282c33"
  text-primary: "#e7e8ea"
  text-secondary: "#9b9fa6"
  text-muted: "#62666d"
  accent-indigo: "#6571e3"
  accent-blue: "#5b82e6"
  accent-cyan: "#3aa6c9"
  accent-teal: "#1fb39c"
  accent-green: "#43a86d"
  accent-amber: "#c1973f"
  accent-orange: "#cf7a52"
  accent-rose: "#cf6a84"
  accent-violet: "#9b6cf0"
  accent-slate: "#8590a8"
  accent-fg: "#0d0e11"
  danger: "#ef4444"
  danger-outline: "#fb7185"
  warning: "#f59e0b"
typography:
  body:
    fontFamily: "Geist, Inter, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  label:
    fontFamily: "Geist, Inter, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0.04em"
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "normal"
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  xl: "12px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.accent-indigo}"
    textColor: "{colors.accent-fg}"
    rounded: "{rounded.lg}"
    padding: "0 16px"
    height: "36px"
  button-secondary:
    backgroundColor: "{colors.bg-surface}"
    textColor: "{colors.text-secondary}"
    rounded: "{rounded.lg}"
    padding: "0 14px"
    height: "32px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.text-secondary}"
    rounded: "{rounded.lg}"
    padding: "0 14px"
    height: "32px"
  input-default:
    backgroundColor: "{colors.bg-surface}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.lg}"
    padding: "0 12px"
    height: "36px"
  badge-accent:
    backgroundColor: "{colors.accent-indigo}"
    textColor: "{colors.accent-indigo}"
    rounded: "{rounded.md}"
    padding: "6px 12px"
  nav-item-active:
    backgroundColor: "{colors.accent-indigo}"
    textColor: "{colors.accent-indigo}"
    rounded: "{rounded.sm}"
    height: "34px"
---

# Design System: Mellon

## 1. Overview

**Creative North Star: "The Quiet Workbench"**

Mellon is a surface people sit at for hours, not one they visit for a moment.
Every choice optimizes for that: a neutral, tinted-dark bench (`bg-base`
through `bg-overlay`) that never competes with the file tree or the editor
sitting on top of it, and a single accent whose job is purely to mark
selection and primary action — never to decorate. The system explicitly
rejects generic SaaS-cream: no beige/cream backgrounds, no elevated cards
stacked on cards, no gradient accents, no hero-metric tiles. Nothing here
should read as an AI-generated dashboard template.

Density is high and confident. Text runs small (13px body, 11–12.5px for
controls and labels) because the audience is people who already know the
tool, not first-time visitors who need generous whitespace to feel welcomed.
Radii are small and consistent (4–12px) — enough to soften edges, never
enough to feel bubbly. The interface is dark-first (`color-scheme: dark` is
the unmarked default); light is a full parallel token set, not an
afterthought, but every screenshot and default should assume dark.

**Key Characteristics:**
- Tinted-neutral surfaces, four steps deep (`bg-base` → `bg-overlay`), never pure black or pure white.
- One semantic accent variable, swappable across 10 predefined hues — the accent is a *role*, not a fixed brand color.
- Small, dense type (13px base) and tight control heights (28–36px).
- Flat by default; shadows exist only as small ambient cues, not structural devices.
- No card-on-card nesting; a single border-and-fill layer per surface.

## 2. Colors

The palette is almost entirely neutral. Color is spent on exactly one thing at a time: the accent for selection/primary actions, and Tailwind's stock red/rose/amber for danger and warning states. Everything else is a step of tinted gray.

### Primary
- **Signal Accent** (`#6571e3` indigo, shipped default): the only color with intentional presence. Carries selection state, primary buttons, active nav items, focus rings (`--accent-border`), and text-selection highlight. Not a fixed brand color — the token is user-swappable across 10 hues (indigo, blue, cyan, teal, green, amber, orange, rose, violet, slate); whichever a workspace picks, it plays the exact same limited role. No brand color has been deliberately chosen yet; indigo is a placeholder default, not a decision.
- **Accent Glyph** (`#0d0e11`, `--accent-fg`): the text/icon color drawn on top of a solid accent fill (primary button, count badge). A single near-black value used across every accent hue — white text fails WCAG AA (4.5:1) against all 10 hues (as low as 2.6:1 on teal), while this dark glyph clears AA against every one of them (4.5:1+).

### Neutral
- **Void Base** (`#0a0b0d`): the outermost canvas — page background, the layer everything else sits on.
- **Surface** (`#0f1113`): first elevation — panels, catalog blocks, input backgrounds.
- **Elevated** (`#16181c`): second elevation — hover states on surface elements, active tree rows.
- **Overlay** (`#1b1e23`): highest elevation — tooltips, floating menus, popovers.
- **Border Subtle** (`#1c1f24`): hairline dividers that shouldn't announce themselves (skeleton frames, catalog block outlines).
- **Border Default** (`#282c33`): functional borders on inputs, buttons, and cards that need a visible edge.
- **Text Primary** (`#e7e8ea`): headings, primary labels, active nav text.
- **Text Secondary** (`#9b9fa6`): body copy, secondary buttons, inactive nav items, and any functional copy that must stay readable — field labels (`Label`), inline error/empty states (`QueryError`, `QueryErrorPane`), catalog descriptions. Clears WCAG AA (7.4:1 dark / 6.4:1 light) against every surface.
- **Text Muted** (`#62666d`): placeholders, timestamps, disabled and genuinely auxiliary text only. Falls below AA (~3.3:1) against every surface — reserved for content exempt from contrast requirements (placeholder text, disabled controls) or truly decorative hints (`Kbd`). Never use it for copy someone needs to read to use the product.

### Semantic (exceptions to the token system)
- **Danger** (`#ef4444` red-500 / `#fb7185` rose-400 for outlines and text): destructive actions and errors. Deliberately borrowed straight from Tailwind's stock palette rather than tokenized — one of two places raw utility colors are allowed, because danger must stay legible regardless of accent or theme.
- **Warning** (`#f59e0b` amber-500): caution states (e.g. irreversible-but-not-destructive actions).
- **White** (`#ffffff`, `Toggle` thumb only): the other allowed exception. A switch thumb must read as "the moving part" against both an accent-filled track and a neutral `border-default` track, in both themes — no single theme-aware neutral clears that bar the way plain white does.

### Named Rules
**The One Role Rule.** The accent variable exists to mean exactly one thing: "this is selected, active, or the primary action." It never appears as decoration, background wash, or illustration color. If a design calls for "some color" and it isn't marking selection or a primary action, the answer is a neutral, not the accent.

**The No Fixed Brand Color Rule.** Indigo is the shipped default, not a commitment. Any of the 10 accent hues in the frontmatter must look equally correct wherever the accent is used — never hardcode `#6571e3` in a component; always reference the `--accent` token family.

**The Dark Glyph Rule.** Any text or icon drawn on top of a solid `--accent` fill uses `--accent-fg`, and `--accent-fg` is always the dark glyph, never white. This is not a stylistic choice — it's the only value that keeps every one of the 10 accent hues at WCAG AA.

## 3. Typography

**Body/UI Font:** Geist, with Inter and `system-ui` as fallbacks.
**Mono Font:** JetBrains Mono, for code, kbd hints, and technical labels (file paths, catalog block names).

**Character:** A single geometric-humanist sans running small and dense, paired with a monospace used sparingly to mark "this is a technical/structural label, not prose" — catalog names, keyboard shortcuts, uppercase section labels.

### Hierarchy
- **Title** (600 weight, ~15–16px, 1.25 line-height): editor headers, settings section titles.
- **Body** (400 weight, 13px, 1.5 line-height): the base size for nearly all UI text — buttons, menu items, tree rows, inputs.
- **Label** (500 weight, 11–12px, 1.3 line-height, occasionally uppercase + `0.04em` tracking): field labels, catalog row labels, badges.
- **Mono Label** (400 weight, 10–11px, mono): kbd hints, catalog component names, code.

### Named Rules
**The One Size Down Rule.** Nearly every control sits between 11px and 13.5px. Reach for 15px+ only for true section titles (settings headers, editor titles) — never for buttons, inputs, or menu items, no matter how "important" the action feels.

## 4. Elevation

Mellon is flat by default. Depth comes from tinted-neutral layering (`bg-base` → `bg-overlay`), not shadows. Shadows exist only as two very small, low-opacity ambient cues — never as a structural device to make something feel like it's "floating."

### Shadow Vocabulary
- **Ambient Small** (dark: `0 1px 2px rgba(0,0,0,0.5)`; light: `0 1px 2px rgba(0,0,0,0.05)`): the default `--shadow-sm`, used on rare inline elements (e.g. the toggle's thumb).
- **Ambient Medium** (dark: `0 1px 2px rgba(0,0,0,0.4), 0 8px 28px rgba(0,0,0,0.36)`; light: `0 1px 2px rgba(0,0,0,0.06), 0 10px 30px rgba(15,18,25,0.1)`): the default `--shadow-md`, used on the highest-elevation layer only (tooltips, floating popovers) — anything portaled above the page.

### Named Rules
**The Flat-By-Default Rule.** Surfaces are flat at rest. A shadow only appears on something that visually floats above the page flow (tooltip, menu, popover) — never on a card, panel, or button just to give it "presence."

## 5. Components

### Buttons
- **Shape:** rounded corners scale with size — `xs` 5px, `sm` 7px, `md`/`lg` 8px. Never sharp, never pill-shaped except where explicitly a toggle/round control.
- **Primary:** solid accent fill, `--accent-fg` text — a single dark glyph (`#0d0e11`) used across all 10 accent hues, verified at ≥4.5:1 against each. `hover:opacity-90` as the only hover treatment.
- **Secondary:** `border-default` outline, `bg-surface` fill, text steps from secondary → primary on hover, background steps to elevated.
- **Ghost / Danger / Danger-outline / Warning / Warning-solid / Accent-subtle:** each a restrained variant of the same shape and sizing grid — color communicates intent (danger = red-500/10 wash, warning = amber-500 wash, accent-subtle = accent at 14% opacity), never a different shape or size logic.
- **Disabled:** `opacity-50` + `cursor-not-allowed`, applied uniformly across every variant. No separate disabled palette.
- **Sizes:** four steps (`xs` 24px-ish/`sm` 32px/`md` 36px/`lg` 34px) — pick the smallest size that still meets a comfortable click target; don't default to `lg`.

### Inputs / Fields
- **Style:** `border-default` outline, `bg-surface` fill, `rounded-lg` (8px), text at 13–13.5px.
- **Focus:** border shifts to `--accent-border` (a semi-transparent accent tint) *and* the same 2px `--accent-border` outline every other focusable control gets from the global `:focus-visible` rule — no layout shift, but never border-only; a lone 1px color shift isn't a strong enough signal on its own.
- **Disabled:** `opacity-60` + `cursor-not-allowed`.
- **Read-only:** a visually distinct variant (`bg-elevated`, muted text, no border-default) rather than a disabled input — read-only is a state, not a broken control.

### Navigation (`NavItem`, sidebar)
- **Style:** 34px-tall rows, 7px radius, no border. Inactive rows are transparent with secondary text; hovering steps the background to `bg-elevated` and text to primary. Active is the accent-subtle background + accent text — the same "one role" accent treatment used everywhere else.

### Menu Items (`MenuItem`, dropdowns)
- **Style:** 32px-tall rows, no radius (menus clip via the parent container's radius), transparent at rest, `bg-elevated` on hover. Danger variant swaps text to rose-400; no background change until hover.

### Toggle
- **Style:** 38×22px pill track, accent fill when on, `border-default` fill when off. A single white thumb slides with a 150ms transform transition — no color transition on the thumb itself, only position. The thumb's shadow references `--shadow-sm` rather than an inline value. White is a deliberate exception to the token system here (like Danger/Warning below) — a switch thumb reads as "the moving physical part" precisely because it stays neutral white against every accent and every theme; tokenizing it to a theme-aware neutral would make it disappear against `border-default` in the off state.

### Badges
- **Style:** three roles, not sizes — `accent` (accent-subtle background, rounded-md) for status, `muted` (bare text, no fill) for secondary metadata, `count` (solid accent, `rounded-full`) for numeric counters. Never invent a fourth visual role; reuse one of these three.

### Skeletons
- **Style:** `bg-elevated` blocks with `animate-pulse`, `rounded-[5px]`. Each skeleton mirrors the exact layout of the content it replaces (tree rows, editor header + lines, member rows, invitation rows) rather than a generic shimmer box — the loading state should be recognizable as "this specific screen, loading," not a placeholder page.

### Tooltip
- **Style:** `bg-overlay` fill, `border-default` outline, `rounded-[6px]`, `--shadow-md`. Appears after a 280ms hover delay (deliberately not instant — avoids flickering on incidental mouse passes), positioned via a portal so it never clips inside scroll containers.

### Design System Catalog (signature component)
The admin-only catalog (`Settings → Design system`) renders every primitive and variant live against real tokens, grouped into named blocks with a mono-label header and description. It is the single source of visual truth for the system — when in doubt about what a component should look like, the catalog (not a Figma file) is the answer.

## 6. Do's and Don'ts

### Do:
- **Do** reference semantic tokens (`bg-surface`, `text-muted`, `--accent`) in every component; never hardcode a hex value in `className` or inline styles.
- **Do** keep the accent to exactly one job per screen: marking selection or the primary action.
- **Do** add a showcase block to `DesignSystemCatalog.tsx` for every new primitive or variant (see `apps/frontend/CONVENTIONS.md`).
- **Do** design hover, focus, disabled, and loading states explicitly for every interactive component — real-time collaboration means these states are visible constantly, not edge cases.
- **Do** keep shadows to the two ambient values above, reserved for portaled/floating elements only — even a small inline shadow (e.g. the `Toggle` thumb) references `--shadow-sm`, never a hardcoded `rgba(...)`.
- **Do** use `text-secondary` for any copy someone must read to use the product (labels, error/empty states, descriptions). Reserve `text-muted` for placeholders, timestamps, disabled text, and decorative hints — it falls below WCAG AA (~3.3:1) and should never carry required copy.

### Don't:
- **Don't** use SaaS-cream: beige/cream backgrounds, gradient accents, or hero-metric tiles with a big number and a gradient underline.
- **Don't** stack cards on cards. One border-and-fill layer per surface; nested containers with their own border + background are a smell.
- **Don't** use `border-left`/`border-right` as a colored accent stripe on cards, list items, or alerts.
- **Don't** use glassmorphism or backdrop blur as a default treatment — nothing in the current system uses it, and it isn't the "quiet workbench" this system is going for.
- **Don't** hardcode `#6571e3` (or any single accent hex) directly in a component — always go through the `--accent` token family so the accent swap and light/dark theme swap both keep working.
- **Don't** introduce a fifth button size or a fourth badge role without first checking whether an existing variant already covers the case.
