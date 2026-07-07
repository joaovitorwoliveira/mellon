# Product

## Register

product

## Users

Small-to-mid teams organizing internal knowledge in a nestable folder tree
(docs, plain text, BlockNote notes, canvases). Users work in real time together — editing files,
seeing teammates' presence, resolving conflicts on concurrent edits. Context:
focused work sessions, switching frequently between the file tree, an editor,
and settings.

## Product Purpose

Mellon is a knowledge workspace: teams organize markdown, plain text, BlockNote
notes (`.note`), and visual canvas files in an infinitely nestable tree, collaborating live over
WebSocket. Success looks like finding and editing the right file with minimal
friction, trusting that changes sync instantly and safely across teammates,
and a UI that gets out of the way of the content.

## Brand Personality

Precise, fast, unadorned — Linear-like. No decorative chrome, no
explaining-itself copy. Confidence expressed through restraint: every control
does exactly one thing, states are immediately legible, and rhythm stays
consistent across the two surfaces (workspace, settings) rather than
personality-per-screen.

## Anti-references

Generic SaaS-cream: beige/cream backgrounds, elevated cards everywhere,
gradient accents, hero-metric tiles. Mellon is a tool people live in for
hours, not a marketing surface — anything that reads as an AI-generated
dashboard template (nested cards, side-stripe accents, glassmorphism) is out.

## Design Principles

1. **Content over chrome** — the file tree and editor are the product; UI
   framing should recede.
2. **One accent, used deliberately** — a single swappable accent color
   (`--accent`) carries selection and primary actions; everything else stays
   neutral.
3. **Consistency compounds** — with only two routes (workspace, settings),
   every shared primitive must look and behave identically everywhere it
   appears; primitives are documented and cataloged, not reinvented per
   screen.
4. **States are first-class** — hover, focus, disabled, loading, and error
   are designed intentionally, not left to browser defaults (real-time
   collaboration surfaces conflicts and presence constantly).
5. **Dark-first, theme-agnostic** — tokens are semantic (`bg-base`,
   `text-primary`, `accent`) so light/dark and accent swaps are free; nothing
   hardcodes hex in components.

## Accessibility & Inclusion

No formal accessibility mandate yet. Default to sane baseline practice
(visible focus states, sufficient contrast between token pairs) without
over-investing beyond what's already in place.
