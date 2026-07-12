# Tickets: GitHub docs sync

Vertical slices for the full package in
[docs/specs/github-docs-sync.md](docs/specs/github-docs-sync.md) (Slice 34).
Work the **frontier**: any ticket whose blockers are all done.

> **Status (2026-07-12):** feature complete on branch `feat/github-integration`.
> Done: Repo Connection via GitHub App; Bind Synced Folder + import inicial
> (both verified end-to-end against the real GitHub API — 9 md files imported
> from this repo's `docs/` with mirrored sub-folders, read-only editors,
> tree badges); Inbound refresh (manual + webhook, HMAC-verified); Unlink
> Synced Folder; Edit Synced Files + Divergence (Pull / Keep); Delete como
> Divergence pendente; Writeback por PR + limpar no merge (single-file and
> batch PR creation via the Git Data API, merge webhook + refresh self-heal
> reconciliation, unlink blocked while a PR is open).
> Deferred within done tickets: ignore rules on bindings; nested-binding
> guard (binding inside/above an already-bound subtree is not blocked yet).
> Local setup: GitHub App `mellon-sync-dev-joao` (env `GITHUB_APP_*` in
> `apps/backend/.env`), webhook via smee channel
> `https://smee.io/IC2srUH22Bkdg1kn` (needed from the inbound refresh
> ticket on: `npx smee-client --url <channel> --target
http://localhost:3000/github-sync/webhook`).

## Repo Connection via GitHub App

**What to build:** OWNER can install the Mellon GitHub App, pick a repo and
branch, see a Repo Connection on the workspace, and disconnect it. Login OAuth
stays separate — this is App installation for repo content access.

**Blocked by:** None — can start immediately.

- [x] OWNER can complete GitHub App install and select a repository (and branch)
- [x] Workspace shows the Repo Connection and OWNER can disconnect it
- [x] MEMBER/GUEST cannot create or change Repo Connections
- [x] Existing GitHub login OAuth is unchanged and not used as the sync credential

## Bind Synced Folder + import inicial

**What to build:** OWNER binds a workspace folder to a Repo Connection path;
md/txt under that path appear as Synced Files with badges, are readable, and
are read-only. Native Files (`.note` / `.canvas`) may sit in the same tree and
are ignored by sync.

**Blocked by:** Repo Connection via GitHub App

- [x] OWNER can bind a folder to a Repo Connection + repo path (optional ignore)
- [x] md/txt under the path are imported as Synced Files with visible Synced state
- [x] Synced Files are read-only in the editor in this ticket
- [x] `.note` / `.canvas` under the Synced Folder remain Native and are not imported from Git

## Inbound refresh (manual + webhook)

**What to build:** Synced Files stay fresh when the bound branch changes —
OWNER/MEMBER can refresh manually, and a push webhook updates the mirror.
Open UIs receive the same realtime workspace mutations as other file writes.

**Blocked by:** Bind Synced Folder + import inicial

- [x] Manual refresh updates Synced Files from the bound branch tip
- [x] Push webhook to the bound branch updates Synced Files without a full re-bind
- [x] Inbound file changes emit realtime workspace mutation events
- [x] Non-divergent Synced Files match tip content after a successful refresh

## Unlink Synced Folder

**What to build:** OWNER can unlink a Synced Folder. Synced Files become Native
Files, content is kept, and any pending Divergence is discarded. Native
siblings are unchanged.

**Blocked by:** Bind Synced Folder + import inicial

- [x] OWNER can unlink the Synced Folder binding
- [x] Former Synced Files remain in the tree as Native (no Synced badge / mapping)
- [x] Content is preserved; pending Divergence is discarded
- [x] Native Files that lived under the folder are untouched

## Edit Synced Files + Divergence (Pull / Keep)

**What to build:** OWNER/MEMBER can edit Synced Files. Divergence is visible.
Inbound never overwrites while Divergence exists — user chooses Pull (take
repo) or Keep local. New md/txt created inside a Synced Folder are Synced Files
in Divergence until Writeback.

**Blocked by:** Inbound refresh (manual + webhook)

- [x] OWNER/MEMBER can edit Synced File content; GUEST cannot
- [x] Divergence is visible on edited Synced Files
- [x] Inbound does not overwrite a divergent Synced File; Pull and Keep work
- [x] New md/txt under a Synced Folder are Synced + Divergence (not yet on the branch)

## Delete como Divergence pendente

**What to build:** Deleting a Synced File that exists on the branch becomes
pending-deletion Divergence (not a silent Git delete). User can restore or
leave it for Writeback.

**Blocked by:** Edit Synced Files + Divergence (Pull / Keep)

- [x] Delete of a tip-backed Synced File does not remove it from the repo by itself
- [x] Pending-deletion Divergence is visible and distinct from a normal edit
- [x] User can restore the file (clear pending deletion) before Writeback
- [x] Inbound does not recreate the file while pending deletion is active

## Writeback por PR + limpar no merge

**What to build:** OWNER/MEMBER can open a GitHub PR for one Synced File or a
batch of Divergence (edits, adds, deletes). No silent push to the bound branch.
After the PR merges, a webhook clears Divergence and aligns tip metadata.

**Blocked by:** Edit Synced Files + Divergence (Pull / Keep); Delete como Divergence pendente

- [x] User can open a PR for a single divergent Synced File
- [x] User can open a PR for a batch of Divergence (edits / adds / deletes)
- [x] Mellon does not commit directly to the bound/default branch
- [x] After the Writeback PR merges, Divergence clears and Synced state matches tip
