# Remove every upgrade affordance

Status: ready-for-agent

## Parent

[Portfolio publication (Slices 38–41)](../spec.md)

## What to build

No screen in Mellon offers a way to upgrade, because there is nothing to upgrade
to. A visitor who reaches a limit is told plainly what the limit is and that they
have reached it, and is not handed a button that promises relief and delivers a
feedback form.

The paid-plan interest dialog and its hook are removed along with all six of
their call sites: the sidebar rail, the workspace switcher, the settings account
section, the file tree, the workspace section, and the members section. The
`onNeedMore` callback props that exist only to open that dialog — threaded
through the tree create actions and the tree context menu — go with them.

The plan row in the settings account section is removed entirely, together with
its free/paid labels and access descriptions. A row reading "Free plan" carries
no information when no other plan exists.

The existing limit copy stays as-is. It states a fact; only the call to action is
removed. Do not raise the limits to hide them — visible gating is evidence that
entitlements were implemented.

The dialog only posted to the generic feedback endpoint, so no backend contract
changes. The feedback feature keeps one consumer after this ticket (the roadmap
feedback form), and is handled in "Roadmap surfaces out, feedback channel in,
About block".

## Acceptance criteria

- [ ] The paid-plan interest dialog component and its hook no longer exist
- [ ] None of the six former call sites references the dialog, and the
      `onNeedMore` prop chains that existed only to open it are gone
- [ ] The plan row, its labels and its access descriptions are gone from the
      settings account section
- [ ] Plan-related i18n keys are removed from both the `en` and `pt-BR` catalogs
- [ ] Reaching the workspace, file and member limits still shows the existing
      plain limit message, with no call to action
- [ ] Non-LLM entitlement values are unchanged
- [ ] No backend module, route or DTO is modified
- [ ] Typecheck, tests and lint pass across the monorepo

## Blocked by

- None — can start immediately
