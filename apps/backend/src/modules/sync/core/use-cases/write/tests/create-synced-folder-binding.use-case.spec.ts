import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import type { RepoConnection, SyncedFolderBinding } from '@prisma/client';

import type { FileDto, FileType, FileWithContentDto, FolderDto, JsonValue } from '@mellon/shared';

import type { GithubTreeEntry } from '../../../../../../github-app/types';
import {
  createSyncedFolderBindingUseCase,
  type CreateSyncedFolderBindingDeps,
} from '../create-synced-folder-binding.use-case';

const ISO = '2026-01-01T00:00:00.000Z';

const connection: RepoConnection = {
  id: 'connection-1',
  workspaceId: 'workspace-1',
  installationId: 42,
  accountLogin: 'acme',
  repoFullName: 'acme/docs',
  branch: 'main',
  status: 'ACTIVE',
  createdAt: new Date(ISO),
  updatedAt: new Date(ISO),
};

const binding: SyncedFolderBinding = {
  id: 'binding-1',
  repoConnectionId: 'connection-1',
  folderId: 'folder-root',
  repoPath: 'docs',
  createdAt: new Date(ISO),
  updatedAt: new Date(ISO),
};

const boundFolder: FolderDto = {
  id: 'folder-root',
  name: 'Docs',
  parentId: null,
  sortOrder: 0,
  createdAt: ISO,
  updatedAt: ISO,
};

const input = {
  workspaceId: 'workspace-1',
  createdById: 'user-1',
  repoConnectionId: 'connection-1',
  folderId: 'folder-root',
  repoPath: 'docs',
};

function folderDto(id: string, name: string, parentId: string | null): FolderDto {
  return { id, name, parentId, sortOrder: 0, createdAt: ISO, updatedAt: ISO };
}

function fileRecord(id: string, name: string, type: FileType, folderId: string): FileDto {
  return {
    id,
    name,
    type,
    folderId,
    sortOrder: 0,
    contentVersion: 1,
    createdAt: ISO,
    updatedAt: ISO,
  };
}

type SetupOptions = {
  tree?: GithubTreeEntry[];
  existingFolders?: FolderDto[];
  existingFilesByFolder?: Record<string, FileDto[]>;
};

function setup(options: SetupOptions = {}) {
  const findByWorkspaceAndId = jest.fn().mockResolvedValue(connection);
  const findBindingByFolderId = jest.fn().mockResolvedValue(null);
  const createBinding = jest.fn().mockResolvedValue(binding);
  const createFileState = jest.fn().mockResolvedValue(undefined);
  const getFolder = jest.fn().mockResolvedValue(boundFolder);
  const listFolders = jest.fn().mockResolvedValue(options.existingFolders ?? []);
  const createFolder = jest.fn(
    (_ws: string, _uid: string, folderInput: { name: string; parentId: string }) =>
      Promise.resolve(
        folderDto(`folder-${folderInput.name}`, folderInput.name, folderInput.parentId),
      ),
  );
  const listFiles = jest.fn((_ws: string, folderId: string) =>
    Promise.resolve(options.existingFilesByFolder?.[folderId] ?? []),
  );
  const createFile = jest.fn(
    (
      _ws: string,
      _uid: string,
      fileInput: { name: string; type: FileType; content: JsonValue; folderId: string },
    ): Promise<FileWithContentDto> =>
      Promise.resolve({
        id: `file:${fileInput.folderId}/${fileInput.name}`,
        name: fileInput.name,
        type: fileInput.type,
        folderId: fileInput.folderId,
        sortOrder: 0,
        contentVersion: 1,
        content: fileInput.content,
        createdAt: ISO,
        updatedAt: ISO,
      }),
  );
  const getBranchTree = jest.fn().mockResolvedValue(options.tree ?? []);
  const getBlobText = jest.fn((_i: number, _o: string, _r: string, sha: string) =>
    Promise.resolve(`text-${sha}`),
  );

  const deps: CreateSyncedFolderBindingDeps = {
    repository: { findByWorkspaceAndId, findBindingByFolderId, createBinding, createFileState },
    getFolder,
    listFolders,
    createFolder,
    listFiles,
    createFile,
    getBranchTree,
    getBlobText,
  };

  return {
    deps,
    findByWorkspaceAndId,
    findBindingByFolderId,
    createBinding,
    createFileState,
    createFolder,
    createFile,
    getBlobText,
    getBranchTree,
  };
}

describe('createSyncedFolderBindingUseCase', () => {
  it('imports md and txt blobs under the path and records their file states', async () => {
    const s = setup({
      tree: [
        { path: 'docs', type: 'tree', sha: 't1' },
        { path: 'docs/readme.md', type: 'blob', sha: 'b1', size: 10 },
        { path: 'docs/notes.txt', type: 'blob', sha: 'b2', size: 20 },
        { path: 'docs/logo.png', type: 'blob', sha: 'b3', size: 30 },
      ],
    });

    const result = await createSyncedFolderBindingUseCase(s.deps, input);

    expect(result.import).toEqual({ filesImported: 2, foldersCreated: 0, filesSkipped: 0 });
    expect(result.binding.id).toBe('binding-1');
    expect(s.createBinding).toHaveBeenCalledWith({
      repoConnectionId: 'connection-1',
      folderId: 'folder-root',
      repoPath: 'docs',
    });

    expect(s.createFile).toHaveBeenCalledWith(
      'workspace-1',
      'user-1',
      {
        name: 'readme.md',
        type: 'MARKDOWN',
        content: { markdown: 'text-b1' },
        folderId: 'folder-root',
      },
      undefined,
    );
    expect(s.createFile).toHaveBeenCalledWith(
      'workspace-1',
      'user-1',
      { name: 'notes.txt', type: 'TEXT', content: { text: 'text-b2' }, folderId: 'folder-root' },
      undefined,
    );

    expect(s.createFileState).toHaveBeenCalledWith({
      bindingId: 'binding-1',
      fileId: 'file:folder-root/readme.md',
      repoPath: 'docs/readme.md',
      tipSha: 'b1',
      syncedContentVersion: 1,
    });
    expect(s.getBlobText).not.toHaveBeenCalledWith(42, 'acme', 'docs', 'b3');
  });

  it('materializes nested sub-folders mirroring the repo structure', async () => {
    const s = setup({
      tree: [
        { path: 'docs/guides/setup.md', type: 'blob', sha: 'b1', size: 5 },
        { path: 'docs/guides/advanced/deep.md', type: 'blob', sha: 'b2', size: 5 },
      ],
    });

    const result = await createSyncedFolderBindingUseCase(s.deps, input);

    expect(result.import).toEqual({ filesImported: 2, foldersCreated: 2, filesSkipped: 0 });
    expect(s.createFolder).toHaveBeenNthCalledWith(
      1,
      'workspace-1',
      'user-1',
      { name: 'guides', parentId: 'folder-root' },
      undefined,
    );
    expect(s.createFolder).toHaveBeenNthCalledWith(
      2,
      'workspace-1',
      'user-1',
      { name: 'advanced', parentId: 'folder-guides' },
      undefined,
    );
    expect(s.createFile).toHaveBeenLastCalledWith(
      'workspace-1',
      'user-1',
      expect.objectContaining({ folderId: 'folder-advanced', name: 'deep.md' }),
      undefined,
    );
  });

  it('reuses an existing sub-folder case-insensitively instead of creating a duplicate', async () => {
    const s = setup({
      tree: [{ path: 'docs/guides/setup.md', type: 'blob', sha: 'b1', size: 5 }],
      existingFolders: [folderDto('existing-guides', 'Guides', 'folder-root')],
    });

    const result = await createSyncedFolderBindingUseCase(s.deps, input);

    expect(result.import.foldersCreated).toBe(0);
    expect(s.createFolder).not.toHaveBeenCalled();
    expect(s.createFile).toHaveBeenCalledWith(
      'workspace-1',
      'user-1',
      expect.objectContaining({ folderId: 'existing-guides', name: 'setup.md' }),
      undefined,
    );
  });

  it('skips blobs larger than one megabyte without fetching their content', async () => {
    const s = setup({
      tree: [
        { path: 'docs/big.md', type: 'blob', sha: 'big', size: 1024 * 1024 + 1 },
        { path: 'docs/ok.md', type: 'blob', sha: 'ok', size: 10 },
      ],
    });

    const result = await createSyncedFolderBindingUseCase(s.deps, input);

    expect(result.import).toEqual({ filesImported: 1, foldersCreated: 0, filesSkipped: 1 });
    expect(s.getBlobText).toHaveBeenCalledTimes(1);
    expect(s.getBlobText).toHaveBeenCalledWith(42, 'acme', 'docs', 'ok');
    expect(s.createFileState).toHaveBeenCalledTimes(1);
  });

  it('skips a blob whose name collides with an existing file in the target folder', async () => {
    const s = setup({
      tree: [{ path: 'docs/readme.md', type: 'blob', sha: 'b1', size: 5 }],
      existingFilesByFolder: {
        'folder-root': [fileRecord('existing', 'README.md', 'MARKDOWN', 'folder-root')],
      },
    });

    const result = await createSyncedFolderBindingUseCase(s.deps, input);

    expect(result.import).toEqual({ filesImported: 0, foldersCreated: 0, filesSkipped: 1 });
    expect(s.createFile).not.toHaveBeenCalled();
    expect(s.createFileState).not.toHaveBeenCalled();
  });

  it('rejects when the connection is not in the workspace', async () => {
    const s = setup();
    s.findByWorkspaceAndId.mockResolvedValue(null);

    await expect(createSyncedFolderBindingUseCase(s.deps, input)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(s.createBinding).not.toHaveBeenCalled();
  });

  it('rejects when the folder is not in the workspace', async () => {
    const s = setup();
    s.deps.getFolder = jest.fn().mockRejectedValue(new NotFoundException('Folder not found'));

    await expect(createSyncedFolderBindingUseCase(s.deps, input)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(s.createBinding).not.toHaveBeenCalled();
  });

  it('rejects a repo path containing a parent segment', async () => {
    const s = setup();

    await expect(
      createSyncedFolderBindingUseCase(s.deps, { ...input, repoPath: 'docs/../secret' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(s.createBinding).not.toHaveBeenCalled();
  });

  it('rejects when the folder is already bound', async () => {
    const s = setup();
    s.findBindingByFolderId.mockResolvedValue(binding);

    await expect(createSyncedFolderBindingUseCase(s.deps, input)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(s.createBinding).not.toHaveBeenCalled();
  });
});
