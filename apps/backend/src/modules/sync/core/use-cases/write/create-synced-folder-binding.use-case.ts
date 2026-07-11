import { ConflictException, NotFoundException } from '@nestjs/common';
import type { RepoConnection } from '@prisma/client';

import {
  nameCollides,
  type CreateSyncedFolderBindingRequest,
  type CreateSyncedFolderBindingResponse,
  type FileDto,
  type FileType,
  type FileWithContentDto,
  type FolderDto,
  type JsonValue,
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

const MAX_BLOB_SIZE_BYTES = 1024 * 1024;

export type CreateSyncedFolderBindingDeps = {
  repository: Pick<
    RepoConnectionRepositoryContract & SyncedFolderBindingRepositoryContract,
    'findByWorkspaceAndId' | 'findBindingByFolderId' | 'createBinding' | 'createFileState'
  >;
  getFolder: (workspaceId: string, folderId: string) => Promise<FolderDto>;
  listFolders: (workspaceId: string) => Promise<FolderDto[]>;
  createFolder: (
    workspaceId: string,
    createdById: string,
    input: { name: string; parentId: string },
    excludeSocketId?: string,
  ) => Promise<FolderDto>;
  listFiles: (workspaceId: string, folderId: string) => Promise<FileDto[]>;
  createFile: (
    workspaceId: string,
    createdById: string,
    input: { name: string; type: FileType; content: JsonValue; folderId: string },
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

  const folderResolver = createFolderResolver(await deps.listFolders(ctx.workspaceId));
  const fileNamesByFolder = new Map<string, Set<string>>();

  let filesImported = 0;
  let foldersCreated = 0;
  let filesSkipped = 0;

  for (const blob of blobs) {
    if (blob.size > MAX_BLOB_SIZE_BYTES) {
      filesSkipped += 1;
      continue;
    }

    const segments = blob.relativePath.split('/');
    const fileName = segments.pop();
    if (!fileName) {
      filesSkipped += 1;
      continue;
    }

    let targetFolderId = ctx.boundFolderId;
    for (const segment of segments) {
      const existingId = folderResolver.find(targetFolderId, segment);
      if (existingId) {
        targetFolderId = existingId;
        continue;
      }
      const created = await deps.createFolder(
        ctx.workspaceId,
        ctx.createdById,
        { name: segment, parentId: targetFolderId },
        ctx.excludeSocketId,
      );
      folderResolver.register(targetFolderId, segment, created.id);
      fileNamesByFolder.set(created.id, new Set());
      foldersCreated += 1;
      targetFolderId = created.id;
    }

    const existingNames = await resolveFileNames(
      deps,
      ctx.workspaceId,
      targetFolderId,
      fileNamesByFolder,
    );
    if (nameCollides({ name: fileName, siblingNames: [...existingNames] })) {
      filesSkipped += 1;
      continue;
    }

    const text = await deps.getBlobText(ctx.connection.installationId, owner, repo, blob.sha);
    const mapping = importContentFor(fileName, text);
    const file = await deps.createFile(
      ctx.workspaceId,
      ctx.createdById,
      { name: fileName, type: mapping.type, content: mapping.content, folderId: targetFolderId },
      ctx.excludeSocketId,
    );
    existingNames.add(fileName);

    await deps.repository.createFileState({
      bindingId: ctx.bindingId,
      fileId: file.id,
      repoPath: blob.repoPath,
      tipSha: blob.sha,
    });
    filesImported += 1;
  }

  return { filesImported, foldersCreated, filesSkipped };
}

type FolderResolver = {
  find: (parentId: string, name: string) => string | undefined;
  register: (parentId: string, name: string, id: string) => void;
};

function createFolderResolver(folders: FolderDto[]): FolderResolver {
  const byParent = new Map<string, Map<string, string>>();
  const register = (parentId: string, name: string, id: string): void => {
    const children = byParent.get(parentId) ?? new Map<string, string>();
    children.set(name.toLowerCase(), id);
    byParent.set(parentId, children);
  };
  for (const folder of folders) {
    if (!folder.parentId) continue;
    register(folder.parentId, folder.name, folder.id);
  }
  return {
    find: (parentId, name) => byParent.get(parentId)?.get(name.toLowerCase()),
    register,
  };
}

async function resolveFileNames(
  deps: CreateSyncedFolderBindingDeps,
  workspaceId: string,
  folderId: string,
  cache: Map<string, Set<string>>,
): Promise<Set<string>> {
  const cached = cache.get(folderId);
  if (cached) return cached;
  const files = await deps.listFiles(workspaceId, folderId);
  const names = new Set(files.map((file) => file.name));
  cache.set(folderId, names);
  return names;
}
