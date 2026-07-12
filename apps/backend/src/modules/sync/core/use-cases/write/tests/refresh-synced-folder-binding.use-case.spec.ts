import type { RepoConnection, SyncedFileState, SyncedFolderBinding } from '@prisma/client';

import type { FileDto, FileType, FileWithContentDto, FolderDto, JsonValue } from '@mellon/shared';

import type { GithubTreeEntry } from '../../../../../../github-app/types';
import {
  refreshSyncedFolderBindingUseCase,
  type RefreshSyncedFolderBindingDeps,
} from '../refresh-synced-folder-binding.use-case';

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

const input = {
  workspaceId: 'workspace-1',
  actorUserId: 'user-1',
  binding,
  connection,
};

function fileState(fileId: string, repoPath: string, tipSha: string): SyncedFileState {
  return {
    id: `state-${fileId}`,
    bindingId: 'binding-1',
    fileId,
    repoPath,
    tipSha,
    divergence: 'NONE',
    createdAt: new Date(ISO),
    updatedAt: new Date(ISO),
  };
}

function folderDto(id: string, name: string, parentId: string | null): FolderDto {
  return { id, name, parentId, sortOrder: 0, createdAt: ISO, updatedAt: ISO };
}

function fileWithContent(id: string, contentVersion: number): FileWithContentDto {
  return {
    id,
    name: id,
    type: 'MARKDOWN',
    folderId: 'folder-root',
    sortOrder: 0,
    contentVersion,
    content: { markdown: 'current' },
    createdAt: ISO,
    updatedAt: ISO,
  };
}

type SetupOptions = {
  tree?: GithubTreeEntry[];
  states?: SyncedFileState[];
  existingFolders?: FolderDto[];
  fileContentVersion?: number;
};

function setup(options: SetupOptions = {}) {
  const findFileStatesByBinding = jest.fn().mockResolvedValue(options.states ?? []);
  const createFileState = jest.fn().mockResolvedValue(undefined);
  const updateFileStateTipSha = jest.fn().mockResolvedValue(undefined);
  const listFolders = jest.fn().mockResolvedValue(options.existingFolders ?? []);
  const createFolder = jest.fn(
    (_ws: string, _uid: string, folderInput: { name: string; parentId: string }) =>
      Promise.resolve(
        folderDto(`folder-${folderInput.name}`, folderInput.name, folderInput.parentId),
      ),
  );
  const listFiles = jest.fn().mockResolvedValue([] as FileDto[]);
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
  const getFile = jest
    .fn()
    .mockImplementation((_ws: string, id: string) =>
      Promise.resolve(fileWithContent(id, options.fileContentVersion ?? 1)),
    );
  const updateFileContent = jest
    .fn()
    .mockImplementation((_ws: string, id: string) => Promise.resolve(fileWithContent(id, 2)));
  const removeFile = jest.fn().mockResolvedValue(undefined);
  const getBranchTree = jest.fn().mockResolvedValue(options.tree ?? []);
  const getBlobText = jest.fn((_i: number, _o: string, _r: string, sha: string) =>
    Promise.resolve(`text-${sha}`),
  );

  const deps: RefreshSyncedFolderBindingDeps = {
    repository: { findFileStatesByBinding, createFileState, updateFileStateTipSha },
    listFolders,
    createFolder,
    listFiles,
    createFile,
    getFile,
    updateFileContent,
    removeFile,
    getBranchTree,
    getBlobText,
  };

  return {
    deps,
    findFileStatesByBinding,
    createFileState,
    updateFileStateTipSha,
    createFolder,
    createFile,
    getFile,
    updateFileContent,
    removeFile,
    getBlobText,
  };
}

describe('refreshSyncedFolderBindingUseCase', () => {
  it('creates a file and its state when a new blob appears under the path', async () => {
    const s = setup({
      tree: [{ path: 'docs/new.md', type: 'blob', sha: 'a1', size: 10 }],
      states: [],
    });

    const summary = await refreshSyncedFolderBindingUseCase(s.deps, input);

    expect(summary).toEqual({ filesAdded: 1, filesUpdated: 0, filesDeleted: 0, filesSkipped: 0 });
    expect(s.createFile).toHaveBeenCalledWith(
      'workspace-1',
      'user-1',
      {
        name: 'new.md',
        type: 'MARKDOWN',
        content: { markdown: 'text-a1' },
        folderId: 'folder-root',
      },
      undefined,
    );
    expect(s.createFileState).toHaveBeenCalledWith({
      bindingId: 'binding-1',
      fileId: 'file:folder-root/new.md',
      repoPath: 'docs/new.md',
      tipSha: 'a1',
    });
    expect(s.removeFile).not.toHaveBeenCalled();
  });

  it('materializes sub-folders for a newly added nested file', async () => {
    const s = setup({
      tree: [{ path: 'docs/guides/deep.md', type: 'blob', sha: 'a1', size: 10 }],
      states: [],
    });

    const summary = await refreshSyncedFolderBindingUseCase(s.deps, input);

    expect(summary.filesAdded).toBe(1);
    expect(s.createFolder).toHaveBeenCalledWith(
      'workspace-1',
      'user-1',
      { name: 'guides', parentId: 'folder-root' },
      undefined,
    );
    expect(s.createFile).toHaveBeenCalledWith(
      'workspace-1',
      'user-1',
      expect.objectContaining({ name: 'deep.md', folderId: 'folder-guides' }),
      undefined,
    );
  });

  it('updates content and tip sha when a tracked blob changed', async () => {
    const s = setup({
      tree: [{ path: 'docs/readme.md', type: 'blob', sha: 'new-sha', size: 10 }],
      states: [fileState('file-1', 'docs/readme.md', 'old-sha')],
      fileContentVersion: 7,
    });

    const summary = await refreshSyncedFolderBindingUseCase(s.deps, input);

    expect(summary).toEqual({ filesAdded: 0, filesUpdated: 1, filesDeleted: 0, filesSkipped: 0 });
    expect(s.getFile).toHaveBeenCalledWith('workspace-1', 'file-1');
    expect(s.updateFileContent).toHaveBeenCalledWith(
      'workspace-1',
      'file-1',
      { markdown: 'text-new-sha' },
      7,
      'user-1',
      undefined,
    );
    expect(s.updateFileStateTipSha).toHaveBeenCalledWith('file-1', 'new-sha');
    expect(s.createFile).not.toHaveBeenCalled();
  });

  it('does nothing when the tracked blob sha is unchanged', async () => {
    const s = setup({
      tree: [{ path: 'docs/readme.md', type: 'blob', sha: 'same-sha', size: 10 }],
      states: [fileState('file-1', 'docs/readme.md', 'same-sha')],
    });

    const summary = await refreshSyncedFolderBindingUseCase(s.deps, input);

    expect(summary).toEqual({ filesAdded: 0, filesUpdated: 0, filesDeleted: 0, filesSkipped: 0 });
    expect(s.getFile).not.toHaveBeenCalled();
    expect(s.updateFileContent).not.toHaveBeenCalled();
    expect(s.getBlobText).not.toHaveBeenCalled();
    expect(s.removeFile).not.toHaveBeenCalled();
  });

  it('deletes the file when its tracked path disappears from the tree', async () => {
    const s = setup({
      tree: [{ path: 'docs/kept.md', type: 'blob', sha: 'k1', size: 10 }],
      states: [
        fileState('file-kept', 'docs/kept.md', 'k1'),
        fileState('file-gone', 'docs/gone.md', 'g1'),
      ],
    });

    const summary = await refreshSyncedFolderBindingUseCase(s.deps, input);

    expect(summary).toEqual({ filesAdded: 0, filesUpdated: 0, filesDeleted: 1, filesSkipped: 0 });
    expect(s.removeFile).toHaveBeenCalledTimes(1);
    expect(s.removeFile).toHaveBeenCalledWith('workspace-1', 'file-gone', 'user-1', undefined);
  });

  it('skips a new blob larger than one megabyte without creating it', async () => {
    const s = setup({
      tree: [{ path: 'docs/big.md', type: 'blob', sha: 'big', size: 1024 * 1024 + 1 }],
      states: [],
    });

    const summary = await refreshSyncedFolderBindingUseCase(s.deps, input);

    expect(summary).toEqual({ filesAdded: 0, filesUpdated: 0, filesDeleted: 0, filesSkipped: 1 });
    expect(s.getBlobText).not.toHaveBeenCalled();
    expect(s.createFile).not.toHaveBeenCalled();
  });

  it('skips (does not delete or update) a tracked file whose blob grew past one megabyte', async () => {
    const s = setup({
      tree: [{ path: 'docs/readme.md', type: 'blob', sha: 'grown', size: 1024 * 1024 + 1 }],
      states: [fileState('file-1', 'docs/readme.md', 'old-sha')],
    });

    const summary = await refreshSyncedFolderBindingUseCase(s.deps, input);

    expect(summary).toEqual({ filesAdded: 0, filesUpdated: 0, filesDeleted: 0, filesSkipped: 1 });
    expect(s.updateFileContent).not.toHaveBeenCalled();
    expect(s.removeFile).not.toHaveBeenCalled();
  });

  it('threads the excluding socket id through file writes', async () => {
    const s = setup({
      tree: [{ path: 'docs/readme.md', type: 'blob', sha: 'new-sha', size: 10 }],
      states: [fileState('file-1', 'docs/readme.md', 'old-sha')],
    });

    await refreshSyncedFolderBindingUseCase(s.deps, { ...input, excludeSocketId: 'socket-9' });

    expect(s.updateFileContent).toHaveBeenCalledWith(
      'workspace-1',
      'file-1',
      { markdown: 'text-new-sha' },
      1,
      'user-1',
      'socket-9',
    );
  });
});
