Status: resolved

# 01 — `@mention` context picker

## Parent

[Assistant kickoff flow spec](../spec.md)

## Blocked by

None — can start immediately.

## What to build

In the assistant composer, typing `@` opens a file picker (analogous to the existing `[[` wiki-link picker in md/note editors). Selecting a file pulls its content into that stage's context for the current message, alongside the chat history and the currently open file. This is one of the three context sources defined in `CONTEXT.md` — no autonomous project-wide search or fetch is introduced.

## Acceptance criteria

- [x] Typing `@` in the assistant composer triggers a file picker scoped to the current workspace.
- [x] Selecting a file from the picker attaches its content as context for the next message sent in that stage's conversation.
- [x] Multiple files can be `@mention`ed across a conversation; all mentioned files' content remains available as context for later messages in the same session.
- [x] No backend change autonomously fetches or searches other files beyond what's explicitly mentioned, the open file, or chat history.

## Answer

Shipped `@mention` plumbing end-to-end:

- Composer: typing `@` opens the workspace file picker (reuses wiki-link candidate groups); selecting a file inserts `@name` and tracks its id for the send payload.
- Request: `SendAssistantMessageRequest` now accepts `mentionedFileIds` and `openFileId`.
- Persistence: mentioned ids accumulate on `AssistantSession.mentionedFileIds` for the session lifetime (cleared with the session).
- Prompt: backend loads only those ids plus the open file by id (no search), and injects their text into prompt assembly via `computeSearchText`.
