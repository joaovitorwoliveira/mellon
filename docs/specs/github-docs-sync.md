# GitHub docs sync

Feature plan for linking repository documentation into a Mellon workspace so
docs are not a stale manual copy. Roadmap: Slice 34 in
[ROADMAP.md](../ROADMAP.md).

This document is the single source for this feature: glossary, decisions, and
phased delivery. MCP / agent protocol is out of scope here.

## Glossary

**Native File**:
A file whose source of truth lives in Mellon (e.g. `.note`, `.canvas`, and any
md/txt the team chooses to keep only here).
_Avoid_: local file, Mellon-only file, internal doc

**Synced File**:
An md/txt file under a Synced Folder whose intended source of truth is the
bound repository path. Includes files already in the repo and md/txt created
in Mellon that are not yet on the bound branch (Divergence until Writeback).
_Avoid_: imported file, linked file, GitHub file, Pending Sync File

**Synced Folder**:
A workspace folder bound to a Repo Connection path; md/txt under it are
Synced Files (optionally filtered by include/ignore). Native Files
(`.note`, `.canvas`, and any non-synced types) may live in the same tree and
are ignored by sync and Writeback. Unlinking turns Synced Files into Native
Files and discards pending Divergence.
_Avoid_: linked folder, Git sync root, mirror root, `#mellon` marker

**Divergence**:
The state where a Synced File in Mellon differs from the bound branch tip —
edited locally, created only in Mellon, pending deletion, or behind the tip
when the user kept local and the branch moved.
_Avoid_: conflict (until both sides changed without resolution), out of sync, dirty

**Writeback**:
Publishing Mellon-side edits on Synced Files back to the repository as a
pull request (single file or a batch of divergent files), including pending
deletions.
_Avoid_: push, commit sync, auto-commit

**Repo Connection**:
A workspace-level link to an external repository (via GitHub App installation)
that Synced Folders can bind to. Distinct from GitHub OAuth used for login.
_Avoid_: GitHub login, personal access token, linked account

## Decisions

**MCP deferred.** Sync and MCP looked like the same “integration,” but they
solve different jobs: sync keeps repo docs fresh in the workspace; MCP is
agent read/write into Mellon. The near-term MCP slice was removed. Any agent
protocol waits for a later AI product track (assisted writing, external tools,
doc→task). Sync ships without MCP transport or API keys.

**Repo Connection + Synced Folder (not content markers or user tokens).**
Membership is path-based via a workspace-level Repo Connection (GitHub App +
repo + branch) and Synced Folder bindings (connection + path + ignore). Not
`#mellon` markers in file content. GitHub OAuth login stays auth-only — it is
not the credential for repo content. Separating connection from folder binding
allows multi-repo later and survives the installing user leaving the workspace.

## Problem

Teams keep project docs in Git (`/docs`, READMEs) and also work in Mellon
(planning notes, canvases, collaboration). Without a binding, Mellon becomes a
second copy that drifts. The product must mirror repo docs into the workspace
while leaving Mellon-native artifacts (`.note`, `.canvas`, and other Native
Files) untouched by Git.

## Goals

- OWNER can connect a GitHub repository to a workspace and bind a folder to a
  repo path.
- md/txt under that binding stay fresh via inbound sync (manual + webhook).
- Members can edit Synced Files in Mellon, see Divergence, and Writeback via PR.
- Native Files may live in the same tree and are ignored by sync/Writeback.
- GUEST remains read-only.

## Non-goals

- Bidirectional silent auto-commit to the default branch.
- Content markers (`#mellon`) as the sync membership mechanism.
- Using GitHub OAuth login tokens for repo content.
- Syncing `.note` / `.canvas` to Git (as those types or as exported md).
- MCP, Slack/Jira/Trello, or other AI/agent integrations.
- Providers other than GitHub in v1 (model should not hard-block a later
  provider, but only GitHub is specified here).

## Rules

1. **Mixed tree:** A Synced Folder may contain Native Files. Sync and Writeback
   only touch Synced Files (md/txt under the binding, subject to ignore rules).
2. **New md/txt** created inside a Synced Folder are Synced Files in Divergence
   (not yet on the branch) until Writeback merges (or the user discards).
3. **Inbound with Divergence:** never overwrite. Surface that the tip moved;
   user chooses Pull (take repo), Keep local, or Writeback.
4. **Delete** of a Synced File that exists on the branch becomes Divergence
   (pending deletion) until Writeback includes the removal, or the user
   restores/discards.
5. **Unlink** Synced Folder (or drop connection): Synced Files become Native;
   content kept; pending Divergence discarded. Native siblings unchanged.
6. **Roles:** OWNER manages Repo Connection and Synced Folder bindings.
   MEMBER edits Synced Files, resolves Divergence (Pull/Keep), and opens
   Writeback. GUEST reads only.

## Phased delivery

Plan is the full package; ship in phases.

### Phase A — Inbound mirror

- GitHub App: install flow, minimal permissions (contents read; metadata as
  needed), repo selection.
- Repo Connection CRUD (OWNER).
- Bind an existing or new folder as Synced Folder (path + optional ignore).
- Initial import of md/txt under the path (reuse Slice 16 import ideas where
  useful).
- Refresh: manual + webhook on push to the bound branch.
- UI: badge/state for Synced Folder / Synced File; Synced Files **read-only**
  in this phase.
- Realtime: inbound updates emit the same workspace mutation events as other
  file writes.

**Exit:** connect a repo, bind `/docs`, see md/txt in the tree, push a commit,
see Mellon update without manual re-import.

### Phase B — Edit + Divergence

- Synced Files editable by OWNER/MEMBER.
- Track tip content (or hash/version) per Synced File for Divergence detection.
- Inbound respects Divergence (Pull / Keep).
- UI: Divergence indicator; actions Pull / Keep.
- Deletes → pending-deletion Divergence (no Git change yet).

**Exit:** edit a Synced File, see Divergence; repo advances without clobbering
local; Pull restores tip; Keep preserves local.

### Phase C — Writeback

- App permissions: contents write (or pull-requests + contents) as required to
  open a branch + PR.
- Writeback for one file or a batch of Divergence (edits, new files, deletes).
- After PR merges (webhook), clear Divergence and align tip metadata.
- No silent push to the default/bound branch.

**Exit:** diverge several files, open one PR with the batch, merge, Mellon
returns to clean Synced state.

## Data shape (indicative)

Not a schema commit — guidance for implementation:

- `RepoConnection` on `Workspace`: installation id, account, repo, bound
  branch, status, timestamps.
- Synced Folder binding on `Folder` (or side table): `repoConnectionId`,
  `repoPath`, ignore rules.
- Synced File metadata on `File` (or side table): repo-relative path, tip
  hash/version, divergence kind (`none` | `edited` | `added` | `deleted` |
  `behind`), optional stored tip snapshot if needed for Pull.
- Existing `Folder` / `File` tree and content storage remain the document
  store; sync is metadata + pipelines, not a second tree.

## GitHub App (notes for Phase A)

- Login OAuth ≠ App installation.
- Prefer installation-level access scoped to selected repos.
- Phase A: read contents + webhooks for push.
- Phase C: add write/PR capabilities; document exact permission set in-slice
  before requesting them.
- Rate limits: batch tree fetches; avoid per-file hammering; backoff on 403/429.

## UX sketch

- Settings or workspace integrations: connect GitHub App, list Repo Connections.
- Folder menu: “Sync with repository…” → pick connection + path.
- Tree/editor: Synced badge; Divergence badge + Pull / Keep / Open PR.
- Unlink: confirm that files remain as Native.

## Open implementation details

Decide in-slice; not blockers for this plan:

- Exact Prisma layout (columns on Folder/File vs side tables).
- Whether tip snapshot is stored in DB or re-fetched on Pull.
- Branch: default only in Phase A vs branch picker from day one.
- Multi-Repo Connection UI limits in Phase A (model allows many; UI may start
  at one).
- Conflict when Writeback PR is open and tip moves again (extend Divergence UX).
- Soft-delete storage vs tombstone row for pending deletion.

## Success criteria (full package)

1. Workspace can show live repo docs beside Native planning files in one tree.
2. No silent loss of Mellon edits on inbound.
3. All Git mutations from Mellon go through explicit Writeback PRs.
4. Unlink never requires resolving Divergence first; content can be kept as Native.
5. MCP remains absent from this track.
