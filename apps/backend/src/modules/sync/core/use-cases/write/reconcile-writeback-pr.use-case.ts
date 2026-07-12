import type { DivergenceKind, WritebackPrStatus } from '@prisma/client';

import type { WorkspaceEvent } from '@mellon/shared';

import type { GithubTreeEntry } from '../../../../../github-app/types';
import type {
  RepoConnectionRepositoryContract,
  SyncedFolderBindingRepositoryContract,
} from '../../../types';
import { splitRepoFullName } from '../../helpers/split-repo-full-name.helper';

const BLOB_TYPE = 'blob';
const DIVERGENCE_DELETED: DivergenceKind = 'DELETED';
const WRITEBACK_PR_STATUS_OPEN: WritebackPrStatus = 'OPEN';
const WORKSPACE_EVENT_TYPE = 'sync.fileState.changed';

export type ReconcileWritebackPrDeps = {
  repository: Pick<
    RepoConnectionRepositoryContract & SyncedFolderBindingRepositoryContract,
    | 'findByInstallationAndRepo'
    | 'findWritebackPrByConnectionAndNumber'
    | 'findFileStatesByWritebackPr'
    | 'syncFileState'
    | 'clearFileStateWriteback'
    | 'markWritebackPrMerged'
    | 'deleteFileState'
  >;
  getBranchTree: (
    installationId: number,
    owner: string,
    repo: string,
    ref: string,
  ) => Promise<GithubTreeEntry[]>;
  removeFile: (
    workspaceId: string,
    id: string,
    actorUserId: string,
    excludeSocketId?: string,
  ) => Promise<void>;
  emitEvent?: (event: WorkspaceEvent) => void;
};

export type ReconcileWritebackPrInput = {
  installationId: number;
  repoFullName: string;
  prNumber: number;
  mergeCommitSha: string;
  actorUserId: string;
  excludeSocketId?: string;
};

export async function reconcileWritebackPrUseCase(
  deps: ReconcileWritebackPrDeps,
  input: ReconcileWritebackPrInput,
): Promise<void> {
  const connection = await deps.repository.findByInstallationAndRepo(
    input.installationId,
    input.repoFullName,
  );
  if (!connection) {
    return;
  }

  const pr = await deps.repository.findWritebackPrByConnectionAndNumber(
    connection.id,
    input.prNumber,
  );
  if (!pr || pr.status !== WRITEBACK_PR_STATUS_OPEN) {
    return;
  }

  const states = await deps.repository.findFileStatesByWritebackPr(pr.id);
  const { owner, repo } = splitRepoFullName(connection.repoFullName);
  const tree = await deps.getBranchTree(input.installationId, owner, repo, input.mergeCommitSha);
  const blobByRepoPath = new Map(
    tree.filter((entry) => entry.type === BLOB_TYPE).map((entry) => [entry.path, entry]),
  );

  for (const state of states) {
    if (state.divergence === DIVERGENCE_DELETED) {
      await deps.removeFile(
        connection.workspaceId,
        state.fileId,
        input.actorUserId,
        input.excludeSocketId,
      );
      await deps.repository.deleteFileState(state.fileId);
      continue;
    }

    const blob = blobByRepoPath.get(state.repoPath);
    if (!blob) {
      throw new Error(
        `Writeback PR #${input.prNumber} merged but blob for "${state.repoPath}" is missing from ${input.mergeCommitSha}.`,
      );
    }
    if (state.writebackContentVersion === null) {
      throw new Error(
        `Synced file state ${state.fileId} has an open writeback PR without a content version snapshot.`,
      );
    }

    await deps.repository.syncFileState(state.fileId, {
      tipSha: blob.sha,
      syncedContentVersion: state.writebackContentVersion,
    });
    await deps.repository.clearFileStateWriteback(state.fileId);
  }

  await deps.repository.markWritebackPrMerged(pr.id);
  deps.emitEvent?.({
    type: WORKSPACE_EVENT_TYPE,
    workspaceId: connection.workspaceId,
    actorUserId: input.actorUserId,
  });
}
