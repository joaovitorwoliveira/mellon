# Slice 28 · Plan B — Branded email templates + design-system preview

Restyle every outbound email with a consistent Mellon look, and add an
admin-only **Emails** tab to the design system so templates can be reviewed
visually before (and without) sending.

## 1. Current state

- **7 templates**, each returning bare `<p>…</p>` HTML with no layout, in
  `apps/backend/src/mail/core/templates/`:
  1. `welcome.template.ts` → `welcomeWithVerification(link)` (register + resend)
  2. `welcome.template.ts` → `welcome(appUrl)` (GitHub OAuth first login)
  3. `password-reset.template.ts` → `passwordReset(link)`
  4. `oauth-only-password-reset.template.ts` → `oauthOnlyPasswordReset()`
  5. `email-change-verification.template.ts` → `emailChangeVerification(link)`
  6. `workspace-invitation.template.ts` → `workspaceInvitation({...})`
  7. `product-feedback.template.ts` → `productFeedback({...})` (**internal** —
     sent to the Mellon team, not to end users)
- Every template returns `{ subject, html, text }`. The `MailTemplate` type is
  **re-declared** in several files and imported by relative path (a smell to
  clean up).
- Consumers pass `template.{subject,html,text}` into `MailService.send(...)`
  (`register`, `resend-verification-email`, `oauth-github-callback`,
  `forgot-password`, `request-email-change`, `invite-member`,
  `submit-feedback` use-cases). Delivery = Brevo (`sendViaBrevo`) with
  `htmlContent` / `textContent`.
- **Design system** (`Settings › Design system`, admin-only) renders only
  `DesignSystemCatalog` (UI primitives) via `DesignSystemSection`. No email
  preview, no tabs
  (`apps/frontend/src/features/shell/components/settings/components/design-system/`).

## 2. Key decisions (made — flip if you disagree)

1. **In-house template layer, NOT `@react-email/components`.** Rationale: (a)
   the team already prefers in-house over deps for this kind of thing (Slice 17
   rejected two libs and built `useShortcut`); (b) react-email pulls React + JSX
   server rendering into the Nest backend build; (c) real-world email HTML must
   be `<table>`-based with **inline styles** regardless of the authoring tool,
   so a small shared layout helper is enough. If you'd rather use react-email,
   that changes §3–§4 (it would render to a string via `@react-email/render`).
2. **Templates move to `@mellon/shared` as pure string builders.** They already
   are pure `(input) => { subject, html, text }` functions with zero Nest/Prisma
   coupling. Moving them into `packages/shared/src/mail/` lets the **frontend
   design-system tab import and render them directly** — no backend preview
   endpoint, no admin API, instant/offline preview — while the backend imports
   the exact same functions it sends. One source of truth for what a user
   receives. (Alternative if you object to mail living in shared: keep templates
   in backend and add an admin `GET /admin/email-previews` endpoint the tab
   fetches. More moving parts; not recommended.)
3. **Hardcoded hex in the email layer is allowed — and required.** Emails can't
   use CSS variables, `styles/tokens.css`, external fonts, or reliable dark-mode
   media queries across Gmail/Outlook/Apple Mail. So the email layout inlines
   literal hex values pulled from `docs/DESIGN.md`. This is an explicit,
   documented exception to the "never hardcode hex" rule (which governs the
   in-app UI, not emails). Centralize the values in one `email-tokens.ts` in the
   mail layer so they're not scattered.
4. **Visual direction = Mellon dark, on-brand.** A ~600px centered container on
   `#0a0b0d` (`bg-base`), `#e7e8ea` primary text, `#9b9fa6` secondary, a
   `Mellon` wordmark header, an **indigo `#6571e3` primary CTA button with
   `#0d0e11` glyph text** (the Dark Glyph rule), a hairline divider
   (`#282c33`), and a muted footer. Font stack `-apple-system, "Geist", Inter,
   Segoe UI, Arial, sans-serif` (web fonts won't load in most clients; Geist is
   a progressive enhancement, Arial the realistic fallback). Small, dense,
   unadorned — matches `docs/PRODUCT.md`'s "quiet workbench". Always keep a
   plaintext `text` part for deliverability. Every CTA also prints the raw URL
   below the button (some clients strip or don't trust styled buttons).

## 3. Shared (`packages/shared`) — new `src/mail/`

- `types.ts`: single `EmailTemplate = { subject: string; html: string; text: string }`
  (replaces the duplicated `MailTemplate`). Export from `index.ts`.
- `email-tokens.ts`: the frozen brand hex/spacing values used by the layout
  (bg, surface, text primary/secondary/muted, border, accent, accent-fg,
  radius, font stack, container width). Literal values from `docs/DESIGN.md`.
- `email-layout.ts`: the shared renderer + building blocks, e.g.
  ```ts
  renderEmail(input: {
    previewText?: string;        // hidden preheader
    heading: string;
    bodyBlocks: EmailBlock[];    // paragraphs, CTA, raw-link, divider, note
  }): string                     // full <table>-based, inline-styled HTML doc
  ```
  plus helpers `paragraph(text)`, `ctaButton(label, href)`, `rawLink(href)`,
  `mutedFooter()`, and an internal `escapeHtml`. All output inline styles.
- `templates/` (one file per email, ported from backend, now composing
  `renderEmail`): `welcome.ts` (`welcomeWithVerification`, `welcome`),
  `password-reset.ts`, `oauth-only-password-reset.ts`,
  `email-change-verification.ts`, `workspace-invitation.ts`,
  `product-feedback.ts`. Keep the **same function names and signatures** so
  backend consumers change only their import path.
- `preview.ts` (for the design-system tab): an array describing every template
  with sample inputs, e.g.
  ```ts
  export const EMAIL_PREVIEWS: {
    id: string; name: string; description: string; render: () => EmailTemplate;
  }[]
  ```
  using placeholder links like `https://app.mellon.example/verify-email?token=preview`.
- Barrel exports in `packages/shared/src/index.ts` for `EmailTemplate`, each
  template function, and `EMAIL_PREVIEWS`.

## 4. Backend (`apps/backend`)

Mechanical, low-risk once §3 lands:

- Delete `apps/backend/src/mail/core/templates/*.template.ts` (the 7 files) and
  their `tests/mail-templates.spec.ts` (or repoint the spec at the shared
  functions — see §6).
- Update the 7 consumer use-cases to import the template functions from
  `@mellon/shared` instead of `../../../../../mail/core/templates/...`:
  `register`, `resend-verification-email`, `oauth-github-callback`,
  `forgot-password`, `request-email-change` (auth module), `invite-member`
  (invitations module), `submit-feedback` (feedback module). Call sites and the
  `{subject,html,text}` shape are unchanged.
- `MailService` / `sendViaBrevo` / `MailMessage` are **unchanged** — they still
  receive a ready `{ to, subject, html, text }`. Optionally replace the local
  `MailMessage`'s reliance on a backend `MailTemplate` by referencing the shared
  `EmailTemplate` where convenient (not required).
- `product-feedback` is internal; brand it lightly (it can reuse `renderEmail`)
  but it's lower priority than the six user-facing ones.

## 5. Frontend (`apps/frontend`) — Emails tab in the design system

1. **Tabs at the top of `DesignSystemSection.tsx`.** Add a `SegmentedControl`
   (existing primitive) `Components | Emails` above the content; keep
   `DesignSystemCatalog` for "Components" and render a new `EmailCatalog` for
   "Emails". Section stays admin-only and uses the wide layout
   (`max-w-[920px]`) — Settings.tsx already widens for `design-system`.
2. **`EmailCatalog.tsx`** (new, under `.../design-system/`):
   - Map over `EMAIL_PREVIEWS` from `@mellon/shared`.
   - For each, render a `CatalogBlock` (mono-label name + description) showing:
     the **subject** line (mono/label styling) and the rendered **HTML inside a
     sandboxed `<iframe srcDoc={template.html} sandbox="" />`** so the email's
     inline styles are fully isolated from the app (and vice versa). Give the
     iframe a fixed-ish height with scroll, on a neutral frame.
   - Optionally a per-preview "View plaintext" toggle showing `template.text`.
   - No network calls — everything renders from the shared pure functions.
3. **Barrel** `design-system/index.ts`: export `EmailCatalog` alongside
   `DesignSystemCatalog`.
4. Update `apps/frontend/CONVENTIONS.md` / `docs/DESIGN.md` note only if you add
   a new primitive (you shouldn't need to — reuse `SegmentedControl`,
   `CatalogBlock`, `CatalogRow`).

## 6. Tests

- **Shared** (`packages/shared`, colocated tests): `escapeHtml` escapes
  `& < > "`; every template returns non-empty `subject/html/text`; `html`
  contains the container/wordmark wrapper and, where applicable, the passed
  link; user-controlled input (workspace name, feedback message) is escaped in
  `html`.
- **Backend**: keep coverage that the auth/invitation/feedback use-cases still
  call `sendMail` with the branded `html` (the existing use-case specs mostly
  mock `sendMail`; just ensure imports resolve). Repoint or replace the old
  `mail-templates.spec.ts`.
- Manual: open `Settings › Design system › Emails` as an admin, confirm all 7
  render correctly in the iframe and subjects look right.

## 7. Acceptance criteria

- All outbound emails share one branded, table-based, inline-styled Mellon
  layout with a plaintext fallback; dynamic input is HTML-escaped.
- `Settings › Design system` has a `Components | Emails` tab switch; the Emails
  tab renders every template with sample data in isolated iframes, admin-only.
- Template functions live once in `@mellon/shared`; backend sends and frontend
  previews import the same code. No duplicated `MailTemplate` type remains.
- `pnpm --filter shared test` and `pnpm --filter backend test` pass; frontend
  builds.

## 8. Out of scope

- Actually sending test emails from the UI (preview is render-only).
- Per-recipient localization / i18n of email copy.
- A full light-mode email variant (dark-branded is the single shipped look;
  revisit if a client renders it poorly).
- Migrating `MailService`/Brevo transport or adding new email types.
