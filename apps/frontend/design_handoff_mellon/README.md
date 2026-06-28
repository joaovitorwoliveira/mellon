# Handoff: Mellon — Personal Workspace

## Overview
Mellon is a calm, dark-first personal workspace for developers: a folder tree on the left, the current file (markdown / plain-text / visual canvas) on the right, plus a command palette and a settings surface. This package documents the look and behavior so it can be rebuilt in a real codebase.

## About the Design Files
The files in this bundle are **design references created in HTML** — prototypes showing the intended look and behavior, **not production code to ship directly**. The task is to **recreate these designs in your target codebase's existing environment** (React, Vue, SwiftUI, etc.) using its established patterns, component library, and conventions. If no environment exists yet, pick the most appropriate framework and implement there.

Two reference files are included:
- `Mellon Workspace.dc.html` — the full interactive app (sidebar tree, editor, canvas, command palette ⌘K, settings).
- `Mellon Design Direction.dc.html` — the style guide (principles, color tokens, typography, spacing/radius, base components).

> These are authored in an internal "Design Component" HTML format. Read them as **specifications** — the markup shows structure/styling and the trailing `<script>` class shows state and behavior. Ignore the `<x-dc>` / `support.js` wrapper; it's just the preview runtime.

## Fidelity
**High-fidelity.** Final colors, typography, spacing, and interactions are all specified. Recreate the UI pixel-perfectly using your codebase's libraries and patterns. All exact values are listed under Design Tokens below.

## Design Tokens

### Color — dark theme (default)
- `--bg-base` `#0a0b0d` — app shell, deepest layer
- `--bg-surface` `#0f1113` — sidebar, panels, cards
- `--bg-elevated` `#16181c` — hover, rows
- `--bg-overlay` `#1b1e23` — menus, dialogs, palette
- `--border-subtle` `#1c1f24` — dividers, default edges
- `--border-default` `#282c33` — inputs, controls
- `--text-primary` `#e7e8ea` — titles, primary copy
- `--text-secondary` `#9b9fa6` — body, supporting copy
- `--text-muted` `#62666d` — labels, metadata, icons
- `--shadow-sm` `0 1px 2px rgba(0,0,0,.5)`
- `--shadow-md` `0 1px 2px rgba(0,0,0,.4), 0 8px 28px rgba(0,0,0,.36)`

### Color — light theme (token swap)
- `--bg-base` `#ffffff` · `--bg-surface` `#fafafa` · `--bg-elevated` `#f3f3f4` · `--bg-overlay` `#ffffff`
- `--border-subtle` `#ededee` · `--border-default` `#e2e2e4`
- `--text-primary` `#18191b` · `--text-secondary` `#5c5f66` · `--text-muted` `#8c9097`

### Accent (one signal color, used for selection + primary actions)
Selectable in settings. `--accent-fg` is `#ffffff` except amber (`#1a1405`). `--accent-subtle` ≈ 11–14% alpha of accent; `--accent-border` ≈ 40–42% alpha.
- indigo `#6571e3` (default) · blue `#5b82e6` · cyan `#3aa6c9` · teal `#1fb39c` · green `#43a86d` · amber `#c1973f` · orange `#cf7a52` · rose `#cf6a84` · violet `#9b6cf0` · slate `#8590a8`

### Typography
- **Geist** — interface font (weights 300/400/500/600/700). Fallback: Inter, system-ui.
- **JetBrains Mono** — code blocks, markdown source, metadata, keycaps, section labels.
- Scale: Display 20·600 (−0.02em) · Title 16·600 (−0.01em) · Body 13·400 · Body strong 13·500 · Small 12·400 · Caption 11 mono uppercase (0.1em tracking). Editor H1 25·600, H2 15·600, body 14.5px/1.72.

### Spacing & radius
- 4px base grid: 4 / 8 / 12 / 16 / 24 / 32.
- Radius: sm 4 · md 6 · lg 8 · xl 12 (small and consistent, never bubbly). Pills/avatars 999px.

## Screens / Views

### 1. Sidebar (264px, fixed, `--bg-surface`, right border `--border-subtle`)
- **Workspace switcher** (top): 26px rounded square logo (accent dot) + "Personal / Workspace" labels + a `+` icon button (28px).
- **Search box**: 32px tall, `--bg-base` fill, opens command palette on click; shows a `⌘K` keycap.
- **File tree**: "FILES" caption row (mono, uppercase) + a `⋯` menu. Rows are 30px tall, 6px radius. Indent = `10 + depth*15` px. Folders show a chevron that rotates 90° when expanded; files show md/txt/canvas glyphs. Selected row: `--accent-subtle` background, 2px accent bar on the left, accent icon, primary-weight name. Hover: `--bg-elevated`. Infinite nesting supported.
- **Footer**: 26px round avatar ("M") + "Maya Reyes / Free plan" + a theme-toggle icon button (sun/moon).

### 2. Main — empty / home state (when nothing selected)
Centered column: 56px rounded logo tile → "Welcome back, Maya" (19·600) → one-line subtitle (max 340px) → a row of three 148px "quick action" cards (New note / New canvas / New folder, each icon + title + caption, hover lifts to `--bg-surface`) → a 340px "RECENT" list (36px rows, file glyph + name + relative time).

### 3. Main — file open
- **Editor header** (48px, bottom border): breadcrumb (muted ancestors, primary last segment, chevron separators) on the left; word count / "edited …" meta + a `⋮` menu on the right.
- **Markdown view**: 680px centered column, 44px top padding. Block renderer for h1 (25·600), h2 (15·600, 34px top margin), p (14.5px/1.72 secondary), code (`--bg-surface` card, mono 12.5px), ul (custom 5px round bullets, 8px gaps).
- **Plain text view**: 680px column, full content in JetBrains Mono 13px/1.85, pre-wrap.
- **Canvas view**: dotted-grid background (radial-gradient `--border-subtle` dots, 24px tile). Floating top toolbar (centered pill, `--bg-overlay`, shadow-md): active "add" tool in accent-subtle + rect/ellipse/arrow/frame icon buttons separated by a divider. Sample nodes are absolutely-positioned cards connected by SVG bezier paths with arrowheads; a 100% zoom chip sits bottom-right.

### 4. Command palette (⌘K) — modal overlay
Centered 564px panel near top (13vh), `--bg-overlay`, 13px radius, shadow-md, over a `rgba(0,0,0,.46)` + blur(3px) scrim. Search input row (top) → grouped results (max-height 336px): when empty query shows **Recent / Create / Actions**; when typing, fuzzy-filters into **Go to / Create / Actions**. Each item: glyph + label + optional hint, 38px tall, active item `--bg-elevated`. Footer legend: ↑↓ navigate · ↵ select · esc close. Keyboard: ↑/↓ move selection, Enter runs, Esc closes.

### 5. Settings — full-screen overlay
Header (52px) with "Settings" + a close button (× plus `esc` keycap). Left nav (212px): Account / Appearance / Keyboard / Editor / About. Right pane (620px centered column):
- **Account**: 56px avatar + Change avatar; read-only Display name / Email fields; Free-plan card with Upgrade button.
- **Appearance**: Theme segmented control (Dark / Light); Accent color — 10 round 26px swatches, active has a double-ring halo.
- **Keyboard**: table of shortcuts with mono keycaps.
- **Editor**: Interface font select; Font size range slider (12–20px) with live label; "Monospace for code" toggle switch.
- **About**: logo tile, "Mellon", "v0.1.0 · June 2026", short description.

## Interactions & Behavior
- **Selection** is single-source: one `selected` node id (or `null` → home). Opening a file never reflows the chrome.
- **Tree**: folders toggle an `expanded` map; files set `selected`.
- **Command palette**: ⌘K / ⌘Ctrl+K toggles; arrow keys move a `paletteIndex`; Enter runs the highlighted item; hover sets the index; Esc closes. Query fuzzy-matches `label.includes(query)`.
- **Create actions** push a new node (md/txt/canvas/folder) with an "untitled" preset; folders auto-expand, files auto-select.
- **Shortcuts**: ⌘K palette · ⌘, settings · ⌘J toggle theme · ⌘N new note · ⌘⇧N new folder · ⌘B toggle sidebar · Esc close palette/settings.
- **Theme** is a pure token swap (instant). **Accent** updates a single CSS variable that cascades to selection + actions.
- **Motion**: background/border transitions ~.18–.22s ease; chevron rotate .15s; toggle knob translate .15s. Subtle, never showy.

## State Management
- `theme` ('dark' | 'light'), `accent` (one of 10 keys)
- `expanded` (map of folderId → bool), `selected` (nodeId | null)
- `paletteOpen`, `paletteQuery`, `paletteIndex`
- `settingsOpen`, `settingsSection`
- `editorMono` (bool), `editorSize` (12–20)
- Data model: `Node = Folder | File`; File kinds = `md` | `txt` | `canvas`. The tree is recursive; a flat `byId` index backs lookups, breadcrumbs, and recents. Suggest persisting theme/accent/expanded/selected to local storage.

## Assets
- **Fonts**: Geist + JetBrains Mono (Google Fonts in the prototype; bundle locally or use your app's font pipeline).
- **Icons**: all inline SVG, Lucide-style (1.5–1.8 stroke, round caps): plus, search, folder, file-md, file-txt, canvas (framed grid), chevron, more (dots), sun, moon, settings-gear, close, slider/range, shape tools. Swap for your icon set (Lucide matches 1:1).
- No raster images. Logo is a CSS rounded square with an accent dot.

## Files
- `Mellon Workspace.dc.html` — full app reference (structure + the behavior class at the bottom).
- `Mellon Design Direction.dc.html` — token/style-guide reference.

Open either file in a browser to see it live, or read the markup as the spec.
