Status: ready-for-agent

# 01 — `@mention` context picker

## Parent

[Assistant kickoff flow spec](../spec.md)

## Blocked by

None — can start immediately.

## What to build

In the assistant composer, typing `@` opens a file picker (analogous to the existing `[[` wiki-link picker in md/note editors). Selecting a file pulls its content into that stage's context for the current message, alongside the chat history and the currently open file. This is one of the three context sources defined in `CONTEXT.md` — no autonomous project-wide search or fetch is introduced.

## Acceptance criteria

- [ ] Typing `@` in the assistant composer triggers a file picker scoped to the current workspace.
- [ ] Selecting a file from the picker attaches its content as context for the next message sent in that stage's conversation.
- [ ] Multiple files can be `@mention`ed across a conversation; all mentioned files' content remains available as context for later messages in the same session.
- [ ] No backend change autonomously fetches or searches other files beyond what's explicitly mentioned, the open file, or chat history.
