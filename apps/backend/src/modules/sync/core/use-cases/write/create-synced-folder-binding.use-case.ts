import { ConflictException, NotFoundException } from '@nestjs/common';
import type { RepoConnection } from '@prisma/client';

import {
  type CreateSyncedFolderBindingRequest,
  type CreateSyncedFolderBindingResponse,
  type FolderDto,
  type SyncImportSummary,
} from '@mellon/shared';

import type { GithubTreeEntry } from '../../../../../github-app/types';
import type {
  RepoConnectionRepositoryContract,
  SyncedFolderBindingRepositoryContract,
} from '../../../types';
import { importContentFor } from '../../helpers/import-content.helper';
import { normalizeRepoPath } from '../../helpers/normalize-repo-path.helper';
import { selectImportEntries } from '../../helpers/select-import-entries.helper';
import { splitRepoFullName } from '../../helpers/split-repo-full-name.helper';
import { toSyncedFolderBindingDto } from '../../helpers/to-synced-folder-binding-dto.helper';
import {
  createTreeMaterializer,
  type TreeMaterializerDeps,
} from '../../helpers/tree-materializer.helper';

const MAX_BLOB_SIZE_BYTES = 1024 * 1024;

export type CreateSyncedFolderBindingDeps = TreeMaterializerDeps & {
  repository: Pick<
    RepoConnectionRepositoryContract & SyncedFolderBindingRepositoryContract,
    'findByWorkspaceAndId' | 'findBindingByFolderId' | 'createBinding' | 'createFileState'
  >;
  getFolder: (workspaceId: string, folderId: string) => Promise<FolderDto>;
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

export type CreateSyncedFolderBindingInput = {
  workspaceId: string;
  createdById: string;
  excludeSocketId?: string;
} & CreateSyncedFolderBindingRequest;

export async function createSyncedFolderBindingUseCase(
  deps: CreateSyncedFolderBindingDeps,
  input: CreateSyncedFolderBindingInput,
): Promise<CreateSyncedFolderBindingResponse> {
  const connection = await deps.repository.findByWorkspaceAndId(
    input.workspaceId,
    input.repoConnectionId,
  );
  if (!connection) {
    throw new NotFoundException('Repo connection not found');
  }

  const folder = await deps.getFolder(input.workspaceId, input.folderId);
  const repoPath = normalizeRepoPath(input.repoPath);

  const existingBinding = await deps.repository.findBindingByFolderId(folder.id);
  if (existingBinding) {
    throw new ConflictException('This folder is already bound to a repository path.');
  }

  const binding = await deps.repository.createBinding({
    repoConnectionId: connection.id,
    folderId: folder.id,
    repoPath,
  });

  const summary = await runInitialImport(deps, {
    workspaceId: input.workspaceId,
    createdById: input.createdById,
    excludeSocketId: input.excludeSocketId,
    boundFolderId: folder.id,
    bindingId: binding.id,
    connection,
    repoPath,
  });

  return { binding: toSyncedFolderBindingDto(binding), import: summary };
}

type ImportContext = {
  workspaceId: string;
  createdById: string;
  excludeSocketId?: string;
  boundFolderId: string;
  bindingId: string;
  connection: RepoConnection;
  repoPath: string;
};

async function runInitialImport(
  deps: CreateSyncedFolderBindingDeps,
  ctx: ImportContext,
): Promise<SyncImportSummary> {
  const { owner, repo } = splitRepoFullName(ctx.connection.repoFullName);
  const tree = await deps.getBranchTree(
    ctx.connection.installationId,
    owner,
    repo,
    ctx.connection.branch,
  );
  const blobs = selectImportEntries(tree, ctx.repoPath);

  const materializer = await createTreeMaterializer(deps, {
    workspaceId: ctx.workspaceId,
    createdById: ctx.createdById,
    excludeSocketId: ctx.excludeSocketId,
    boundFolderId: ctx.boundFolderId,
  });

  let filesImported = 0;
  let foldersCreated = 0;
  let filesSkipped = 0;

  for (const blob of blobs) {
    if (blob.size > MAX_BLOB_SIZE_BYTES) {
      filesSkipped += 1;
      continue;
    }

    const outcome = await materializer.materialize(blob.relativePath, async () => {
      const text = await deps.getBlobText(ctx.connection.installationId, owner, repo, blob.sha);
      return importContentFor(blob.relativePath, text);
    });
    if (!outcome.created) {
      filesSkipped += 1;
      continue;
    }

    foldersCreated += outcome.foldersCreated;
    await deps.repository.createFileState({
      bindingId: ctx.bindingId,
      fileId: outcome.fileId,
      repoPath: blob.repoPath,
      tipSha: blob.sha,
      syncedContentVersion: outcome.contentVersion,
    });
    filesImported += 1;
  }

  return { filesImported, foldersCreated, filesSkipped };
}
