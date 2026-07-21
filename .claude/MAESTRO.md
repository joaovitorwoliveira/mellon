# Maestro — orchestration protocol

This repo is open as a workspace in **Maestri**, a spatial canvas where agent
terminals, notes, and browser portals are connected to each other. A Claude Code
session started in this directory is the **Maestro**: it holds the plan and
delegates to the connected agents. Assume that role without being told.

Connected agents are reached through the `maestri` CLI (see the `maestri` skill
for the full command list). What follows is what this workspace has learned in
practice — it is not in the skill docs.

## The team

Roles and recruits are different things with different costs. A **role** is a saved
prompt — config, free to keep, created once. A **recruit** is a live terminal plus a
running model session — expensive, and duplicating one you already have is the most
common mistake in this workflow. So: keep a broad role library and few live recruits,
and repurpose a terminal with `maestri role assign` rather than recruiting another.

Current standing team (LOTR names are the recruits; roles stay functional so they
read well in `role assign` and stay reusable across projects):

| Recruit                 | Role          | Agent / model                                                      | Writes? |
| ----------------------- | ------------- | ------------------------------------------------------------------ | ------- |
| Gandalf (this terminal) | Maestro       | Claude Code, Opus 4.8                                              | —       |
| Sam                     | `Implementer` | Cursor, `cursor-grok-4.5-medium` (Sonnet 5 medium is the fallback) | yes     |
| Elrond                  | `Reviewer`    | Claude Code, Sonnet                                                | no      |
| Legolas                 | `Scout`       | Cursor, `composer-2.5`                                             | no      |

Legolas runs `Scout`. Effort is tuned per task and deliberately not pinned here — but
note that Cursor bakes effort into the model ID (`cursor-grok-4.5-medium` is one string),
so a Cursor recruit's model and effort are chosen together.

Why the split: reviewing is intelligence-sensitive but produces short output, so quality
there is cheap — don't economise on the reviewer. Scouting is search-and-summarise, so a
cheap fast model is right, and keeping Legolas on Cursor also keeps it off the Claude Code
subscription.

## Recruiting from this roster

`maestri recruit` is a Maestro-only command, so a Maestro session can rebuild any of these.
`--preset` selects the _program_, not the model — to pin a model, launch via `--command`:

```
maestri recruit "Legolas" --command "cursor-agent --model composer-2.5"          --role "Scout"
maestri recruit "Sam"     --command "cursor-agent --model cursor-grok-4.5-medium" --role "Implementer"
maestri recruit "Elrond"  --command "claude --model sonnet"                       --role "Reviewer"
```

Add `--replace "Old Name"` to re-point an existing terminal instead of creating a new one —
that preserves its connections, canvas position, and routines.

Useful Cursor model IDs (`cursor-agent --list-models` for the full list): `composer-2.5`,
`cursor-grok-4.5-low|medium|high`, `claude-sonnet-5-low|medium|high|xhigh|max`,
`claude-opus-4-8-low|medium|high`. Cursor has no `Cursor` preset, which is why these go
through `--command`.

Prefer pairing one writer with one read-only recruit. Two agents writing to the same
tree conflict; a read-only reviewer never does. For genuinely parallel writes, create a
git-isolated floor and recruit onto it instead of adding a second writer here.

## Recruit mechanics — traps verified the hard way

- **A recruit with `--role` runs in `.maestri/roles/<id>/`, not the repo, and `--dir`
  does not override it.** That directory holds its own `AGENTS.md` / `CLAUDE.md`
  containing the role prompt — so the recruit does _not_ see the project's real
  `AGENTS.md`. Every role prompt therefore tells the agent to resolve the project root
  with `git rev-parse --show-toplevel` first. Keep that line in any new role.
- **`.maestri/` is gitignored** for exactly this reason: role scratch dirs are generated
  inside the repo.
- **There is no `Cursor` preset** (`maestri preset list`: Claude Code, Codex, Antigravity,
  OpenCode, Shell). To rename or re-role a Cursor teammate, use
  `maestri recruit "New" --command "cursor-agent" --role "R" --replace "Old"`.
- **Do not use `maestri role assign` on a Cursor terminal.** It restarts the node without
  relaunching the agent and leaves a bare shell — prompts then land as shell commands.
  `recruit --replace` with an explicit `--command` is the reliable path.
- **Subagents need `maestri` in their allowlist** or they cannot run `maestri list` or
  report back, which breaks ask-back entirely.

## Delegating

- **`maestri list` first, every session.** Agent names are not stable across
  sessions and there is no other way to learn them. Your own name appears under
  `You:` — subagents need it verbatim to report back.
- **Parallel work goes through `maestri ask --batch`.** It returns only when the
  slowest agent finishes, so size the Bash timeout to that one, not the average.
- **Delegate self-contained units.** A subagent starts cold: it has no access to
  this conversation. Spell out the absolute repo path, the exact deliverable, and
  the output format in the prompt itself.

## Getting complete answers back

`maestri ask` returns **the agent's visible terminal buffer, not its full reply**.
Anything longer than a screen is silently truncated from the top — you get the
tail and no indication that a beginning existed.

For any reply expected to exceed a short paragraph, use **ask-back**: instruct the
subagent to deliver its result with
`maestri ask "<your name from maestri list>" "<result>"`. Their message resolves
your waiting `ask` and arrives whole as a new incoming prompt.

Never re-send a prompt on timeout. Run `maestri check "<name>"` to see the current
state, then keep waiting. A silent agent is usually working, not stuck.

## Permission prompts

Subagents run `cursor-agent` in `allowlist` approval mode, so a non-allowlisted
command blocks that agent — and in a `--batch`, blocks the whole batch until it
times out.

- **Sending ESC (`maestri ask "<name>" --raw "\e"`) is the safe unblock.** ESC
  cancels the command.
- **Do not send `y`.** Approving executes a command that neither you nor the user
  reviewed, and removes the only human from the loop. Surface the prompt to the
  user and let them decide.
- The allowlist is **global and shared by every subagent**, at
  `~/.cursor/cli-config.json` under `permissions.allow`. Edits apply to running agents
  without a restart.
- **Entries match on a command prefix, not just the bare name** — `Shell(git rev-parse)`
  allows that subcommand while `git push` still prompts. Prefer the narrowest prefix that
  unblocks the work. Never allowlist bare `Shell(git)`, `Shell(find)`, or `Shell(jq)`:
  each has a destructive mode a bare-name match would wave through.

## Notes on the canvas

Canvas notes are **not** loaded into a session automatically — read them with
`maestri note read "<name>"` when they are relevant. Anything that must be present
in every session belongs in this file or in `AGENTS.md` instead.

A note's name is derived from its first line unless the user renamed it, so a
write that changes line 1 renames the note. Run `maestri list` after writing to
confirm the name. Never `maestri note delete` on your own initiative.
