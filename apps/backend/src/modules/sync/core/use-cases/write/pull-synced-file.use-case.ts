import { ConflictException, NotFoundException } from '@nestjs/common';
import type { DivergenceKind } from '@prisma/client';

import type { FileWithContentDto, JsonValue, PullSyncedFileResponse } from '@mellon/shared';

import type { GithubTreeEntry } from '../../../../../github-app/types';
import type {
  RepoConnectionRepositoryContract,
  SyncedFolderBindingRepositoryContract,
} from '../../../types';
import { deriveEffectiveDivergence } from '../../helpers/derive-divergence.helper';
import { importContentFor } from '../../helpers/import-content.helper';
import { splitRepoFullName } from '../../helpers/split-repo-full-name.helper';
import { toSyncedFileStateDto } from '../../helpers/to-synced-file-state-dto.helper';

const BLOB_TYPE = 'blob';
const DIVERGENCE_NONE: DivergenceKind = 'NONE';
const DIVERGENCE_EDITED: DivergenceKind = 'EDITED';
const DIVERGENCE_BEHIND: DivergenceKind = 'BEHIND';

export type PullSyncedFileDeps = {
  repository: Pick<
    SyncedFolderBindingRepositoryContract & RepoConnectionRepositoryContract,
    | 'findFileStateByFileId'
    | 'findBindingByWorkspaceAndId'
    | 'findByWorkspaceAndId'
    | 'syncFileState'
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

export type PullSyncedFileInput = {
  workspaceId: string;
  fileId: string;
  actorUserId: string;
  excludeSocketId?: string;
};

export async function pullSyncedFileUseCase(
  deps: PullSyncedFileDeps,
  input: PullSyncedFileInput,
): Promise<PullSyncedFileResponse> {
  const state = await deps.repository.findFileStateByFileId(input.workspaceId, input.fileId);
  if (!state) {
    throw new NotFoundException('Synced file state not found');
  }
  if (state.writebackPrId) {
    throw new ConflictException('This file is part of an open writeback pull request.');
  }

  const binding = await deps.repository.findBindingByWorkspaceAndId(
    input.workspaceId,
    state.bindingId,
  );
  if (!binding) {
    throw new NotFoundException('Synced folder binding not found');
  }
  const connection = await deps.repository.findByWorkspaceAndId(
    input.workspaceId,
    binding.repoConnectionId,
  );
  if (!connection) {
    throw new NotFoundException('Repo connection not found');
  }

  const current = await deps.getFile(input.workspaceId, input.fileId);
  const effectiveDivergence = deriveEffectiveDivergence({
    storedDivergence: state.divergence,
    contentVersion: current.contentVersion,
    syncedContentVersion: state.syncedContentVersion,
  });
  if (effectiveDivergence !== DIVERGENCE_EDITED && effectiveDivergence !== DIVERGENCE_BEHIND) {
    throw new ConflictException('Nothing to pull for this file.');
  }

  const { owner, repo } = splitRepoFullName(connection.repoFullName);
  const tree = await deps.getBranchTree(connection.installationId, owner, repo, connection.branch);
  const blob = tree.find((entry) => entry.type === BLOB_TYPE && entry.path === state.repoPath);
  if (!blob) {
    throw new NotFoundException(
      `Blob for "${state.repoPath}" no longer exists on ${connection.branch}.`,
    );
  }

  const text = await deps.getBlobText(connection.installationId, owner, repo, blob.sha);
  const mapping = importContentFor(state.repoPath, text);
  const updated = await deps.updateFileContent(
    input.workspaceId,
    input.fileId,
    mapping.content,
    current.contentVersion,
    input.actorUserId,
    input.excludeSocketId,
  );

  await deps.repository.syncFileState(input.fileId, {
    tipSha: blob.sha,
    syncedContentVersion: updated.contentVersion,
  });

  return {
    fileState: toSyncedFileStateDto({
      ...state,
      tipSha: blob.sha,
      divergence: DIVERGENCE_NONE,
      syncedContentVersion: updated.contentVersion,
    }),
    file: updated,
  };
}
