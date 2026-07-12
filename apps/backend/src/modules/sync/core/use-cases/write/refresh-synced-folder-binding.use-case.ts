import type { DivergenceKind, RepoConnection, SyncedFolderBinding } from '@prisma/client';

import type {
  FileWithContentDto,
  JsonValue,
  SyncRefreshSummary,
  WorkspaceEvent,
} from '@mellon/shared';

import type { GithubPullRequestStatus, GithubTreeEntry } from '../../../../../github-app/types';
import type {
  RepoConnectionRepositoryContract,
  SyncedFolderBindingRepositoryContract,
} from '../../../types';
import { importContentFor } from '../../helpers/import-content.helper';
import { normalizeRepoPath } from '../../helpers/normalize-repo-path.helper';
import { selectImportEntries } from '../../helpers/select-import-entries.helper';
import { splitRepoFullName } from '../../helpers/split-repo-full-name.helper';
import {
  createTreeMaterializer,
  type TreeMaterializerDeps,
} from '../../helpers/tree-materializer.helper';
import { reconcileWritebackPrUseCase } from './reconcile-writeback-pr.use-case';

const MAX_BLOB_SIZE_BYTES = 1024 * 1024;
const DIVERGENCE_NONE: DivergenceKind = 'NONE';
const DIVERGENCE_BEHIND: DivergenceKind = 'BEHIND';
const DIVERGENCE_DELETED: DivergenceKind = 'DELETED';

export type RefreshSyncedFolderBindingDeps = TreeMaterializerDeps & {
  repository: Pick<
    SyncedFolderBindingRepositoryContract & RepoConnectionRepositoryContract,
    | 'findFileStatesByBinding'
    | 'createFileState'
    | 'syncFileState'
    | 'markFileStateDivergence'
    | 'findOpenWritebackPrsByBinding'
    | 'findByInstallationAndRepo'
    | 'findWritebackPrByConnectionAndNumber'
    | 'findFileStatesByWritebackPr'
    | 'clearFileStateWriteback'
    | 'markWritebackPrMerged'
    | 'deleteFileState'
  >;
  getFile: (workspaceId: string, id: string) => Promise<FileWithContentDto>;
  updateFileContent: (
    workspaceId: string,
    id: string,
    content: JsonValue,
    expectedContentVersion: number,
    actorUserId: string,
    excludeSocketId?: string,
  ) => Promise<FileWithContentDto>;
  removeFile: (
    workspaceId: string,
    id: string,
    actorUserId: string,
    excludeSocketId?: string,
  ) => Promise<void>;
  getBranchTree: (
    installationId: number,
    owner: string,
    repo: string,
    branch: string,
  ) => Promise<GithubTreeEntry[]>;
  getBlobText: (
    installationId: number,
    owner: string,
    repo: string,
    sha: string,
  ) => Promise<string>;
  getPullRequest: (
    installationId: number,
    owner: string,
    repo: string,
    number: number,
  ) => Promise<GithubPullRequestStatus>;
  emitEvent?: (event: WorkspaceEvent) => void;
};

export type RefreshSyncedFolderBindingInput = {
  workspaceId: string;
  actorUserId: string;
  excludeSocketId?: string;
  binding: SyncedFolderBinding;
  connection: RepoConnection;
};

export async function refreshSyncedFolderBindingUseCase(
  deps: RefreshSyncedFolderBindingDeps,
  input: RefreshSyncedFolderBindingInput,
): Promise<SyncRefreshSummary> {
  const { owner, repo } = splitRepoFullName(input.connection.repoFullName);

  await selfHealMergedWritebackPrs(deps, input, owner, repo);

  const tree = await deps.getBranchTree(
    input.connection.installationId,
    owner,
    repo,
    input.connection.branch,
  );
  const repoPath = normalizeRepoPath(input.binding.repoPath);
  const blobs = selectImportEntries(tree, repoPath);

  const states = await deps.repository.findFileStatesByBinding(input.binding.id);
  const stateByRepoPath = new Map(states.map((state) => [state.repoPath, state]));
  const blobByRepoPath = new Map(blobs.map((blob) => [blob.repoPath, blob]));

  const materializer = await createTreeMaterializer(deps, {
    workspaceId: input.workspaceId,
    createdById: input.actorUserId,
    excludeSocketId: input.excludeSocketId,
    boundFolderId: input.binding.folderId,
  });

  const summary: SyncRefreshSummary = {
    filesAdded: 0,
    filesUpdated: 0,
    filesDeleted: 0,
    filesSkipped: 0,
    filesBehind: 0,
  };

  for (const blob of blobs) {
    const state = stateByRepoPath.get(blob.repoPath);

    if (!state) {
      if (blob.size > MAX_BLOB_SIZE_BYTES) {
        summary.filesSkipped += 1;
        continue;
      }
      const outcome = await materializer.materialize(blob.relativePath, async () => {
        const text = await deps.getBlobText(input.connection.installationId, owner, repo, blob.sha);
        return importContentFor(blob.relativePath, text);
      });
      if (!outcome.created) {
        summary.filesSkipped += 1;
        continue;
      }
      await deps.repository.createFileState({
        bindingId: input.binding.id,
        fileId: outcome.fileId,
        repoPath: blob.repoPath,
        tipSha: blob.sha,
        syncedContentVersion: outcome.contentVersion,
      });
      summary.filesAdded += 1;
      continue;
    }

    if (state.divergence === DIVERGENCE_DELETED) {
      continue;
    }
    if (state.divergence === DIVERGENCE_BEHIND) {
      continue;
    }
    if (state.writebackPrId) {
      continue;
    }
    if (blob.sha === state.tipSha) {
      continue;
    }
    if (blob.size > MAX_BLOB_SIZE_BYTES) {
      summary.filesSkipped += 1;
      continue;
    }

    const current = await deps.getFile(input.workspaceId, state.fileId);
    const isDivergent =
      state.divergence !== DIVERGENCE_NONE || current.contentVersion > state.syncedContentVersion;
    if (isDivergent) {
      await deps.repository.markFileStateDivergence(state.fileId, DIVERGENCE_BEHIND);
      summary.filesBehind += 1;
      continue;
    }

    const text = await deps.getBlobText(input.connection.installationId, owner, repo, blob.sha);
    const mapping = importContentFor(blob.relativePath, text);
    const updated = await deps.updateFileContent(
      input.workspaceId,
      state.fileId,
      mapping.content,
      current.contentVersion,
      input.actorUserId,
      input.excludeSocketId,
    );
    await deps.repository.syncFileState(state.fileId, {
      tipSha: blob.sha,
      syncedContentVersion: updated.contentVersion,
    });
    summary.filesUpdated += 1;
  }

  for (const state of states) {
    if (blobByRepoPath.has(state.repoPath)) {
      continue;
    }
    if (state.divergence !== DIVERGENCE_NONE) {
      summary.filesSkipped += 1;
      continue;
    }
    await deps.removeFile(
      input.workspaceId,
      state.fileId,
      input.actorUserId,
      input.excludeSocketId,
    );
    summary.filesDeleted += 1;
  }

  return summary;
}

async function selfHealMergedWritebackPrs(
  deps: RefreshSyncedFolderBindingDeps,
  input: RefreshSyncedFolderBindingInput,
  owner: string,
  repo: string,
): Promise<void> {
  const openPrs = await deps.repository.findOpenWritebackPrsByBinding(input.binding.id);
  for (const pr of openPrs) {
    const status = await deps.getPullRequest(
      input.connection.installationId,
      owner,
      repo,
      pr.number,
    );
    if (!status.merged) {
      continue;
    }
    if (!status.mergeCommitSha) {
      throw new Error(
        `Writeback PR #${pr.number} on ${owner}/${repo} is merged but has no merge commit sha.`,
      );
    }
    await reconcileWritebackPrUseCase(deps, {
      installationId: input.connection.installationId,
      repoFullName: input.connection.repoFullName,
      prNumber: pr.number,
      mergeCommitSha: status.mergeCommitSha,
      actorUserId: input.actorUserId,
      excludeSocketId: input.excludeSocketId,
    });
  }
}
