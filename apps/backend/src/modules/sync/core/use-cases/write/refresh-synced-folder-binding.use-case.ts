import type { RepoConnection, SyncedFolderBinding } from '@prisma/client';

import type { FileWithContentDto, JsonValue, SyncRefreshSummary } from '@mellon/shared';

import type { GithubTreeEntry } from '../../../../../github-app/types';
import type { SyncedFolderBindingRepositoryContract } from '../../../types';
import { importContentFor } from '../../helpers/import-content.helper';
import { normalizeRepoPath } from '../../helpers/normalize-repo-path.helper';
import { selectImportEntries } from '../../helpers/select-import-entries.helper';
import { splitRepoFullName } from '../../helpers/split-repo-full-name.helper';
import {
  createTreeMaterializer,
  type TreeMaterializerDeps,
} from '../../helpers/tree-materializer.helper';

const MAX_BLOB_SIZE_BYTES = 1024 * 1024;

export type RefreshSyncedFolderBindingDeps = TreeMaterializerDeps & {
  repository: Pick<
    SyncedFolderBindingRepositoryContract,
    'findFileStatesByBinding' | 'createFileState' | 'updateFileStateTipSha'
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
      });
      summary.filesAdded += 1;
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
    const text = await deps.getBlobText(input.connection.installationId, owner, repo, blob.sha);
    const mapping = importContentFor(blob.relativePath, text);
    await deps.updateFileContent(
      input.workspaceId,
      state.fileId,
      mapping.content,
      current.contentVersion,
      input.actorUserId,
      input.excludeSocketId,
    );
    await deps.repository.updateFileStateTipSha(state.fileId, blob.sha);
    summary.filesUpdated += 1;
  }

  for (const state of states) {
    if (blobByRepoPath.has(state.repoPath)) {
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
