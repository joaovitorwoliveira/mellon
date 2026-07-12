import type {
  RepoConnection,
  SyncedFileState,
  SyncedFolderBinding,
  WritebackPr,
} from '@prisma/client';

import type { FileDto, FileType, FileWithContentDto, FolderDto, JsonValue } from '@mellon/shared';

import type { GithubPullRequestStatus, GithubTreeEntry } from '../../../../../../github-app/types';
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

function fileState(
  fileId: string,
  repoPath: string,
  tipSha: string,
  overrides: Partial<SyncedFileState> = {},
): SyncedFileState {
  return {
    id: `state-${fileId}`,
    bindingId: 'binding-1',
    fileId,
    repoPath,
    tipSha,
    divergence: 'NONE',
    syncedContentVersion: 1,
    writebackPrId: null,
    writebackContentVersion: null,
    createdAt: new Date(ISO),
    updatedAt: new Date(ISO),
    ...overrides,
  };
}

function writebackPr(overrides: Partial<WritebackPr> = {}): WritebackPr {
  return {
    id: 'pr-1',
    bindingId: 'binding-1',
    number: 7,
    headBranch: 'mellon-writeback/binding-1/1-abcdef',
    htmlUrl: 'https://github.com/acme/docs/pull/7',
    baseSha: 'base-sha',
    status: 'OPEN',
    createdById: 'user-1',
    createdAt: new Date(ISO),
    updatedAt: new Date(ISO),
    ...overrides,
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
  openWritebackPrs?: WritebackPr[];
  pullRequestStatus?: GithubPullRequestStatus;
  writebackPrFileStates?: SyncedFileState[];
  mergeCommitTree?: GithubTreeEntry[];
};

function setup(options: SetupOptions = {}) {
  const findFileStatesByBinding = jest.fn().mockResolvedValue(options.states ?? []);
  const createFileState = jest.fn().mockResolvedValue(undefined);
  const syncFileState = jest.fn().mockResolvedValue(undefined);
  const markFileStateDivergence = jest.fn().mockResolvedValue(undefined);
  const findOpenWritebackPrsByBinding = jest.fn().mockResolvedValue(options.openWritebackPrs ?? []);
  const findByInstallationAndRepo = jest.fn().mockResolvedValue(connection);
  const findWritebackPrByConnectionAndNumber = jest
    .fn()
    .mockResolvedValue((options.openWritebackPrs ?? [])[0] ?? null);
  const findFileStatesByWritebackPr = jest
    .fn()
    .mockResolvedValue(options.writebackPrFileStates ?? []);
  const clearFileStateWriteback = jest.fn().mockResolvedValue(undefined);
  const markWritebackPrMerged = jest.fn().mockResolvedValue(undefined);
  const deleteFileState = jest.fn().mockResolvedValue(undefined);
  const getPullRequest = jest
    .fn()
    .mockResolvedValue(
      options.pullRequestStatus ?? { merged: false, mergeCommitSha: null, state: 'open' },
    );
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
  const mergeCommitSha = options.pullRequestStatus?.mergeCommitSha;
  const getBranchTree = jest.fn((_i: number, _o: string, _r: string, ref: string) =>
    Promise.resolve(
      mergeCommitSha && ref === mergeCommitSha
        ? (options.mergeCommitTree ?? [])
        : (options.tree ?? []),
    ),
  );
  const getBlobText = jest.fn((_i: number, _o: string, _r: string, sha: string) =>
    Promise.resolve(`text-${sha}`),
  );
  const emitEvent = jest.fn();

  const deps: RefreshSyncedFolderBindingDeps = {
    repository: {
      findFileStatesByBinding,
      createFileState,
      syncFileState,
      markFileStateDivergence,
      findOpenWritebackPrsByBinding,
      findByInstallationAndRepo,
      findWritebackPrByConnectionAndNumber,
      findFileStatesByWritebackPr,
      clearFileStateWriteback,
      markWritebackPrMerged,
      deleteFileState,
    },
    listFolders,
    createFolder,
    listFiles,
    createFile,
    getFile,
    updateFileContent,
    removeFile,
    getBranchTree,
    getBlobText,
    getPullRequest,
    emitEvent,
  };

  return {
    deps,
    findFileStatesByBinding,
    createFileState,
    syncFileState,
    markFileStateDivergence,
    findOpenWritebackPrsByBinding,
    findWritebackPrByConnectionAndNumber,
    clearFileStateWriteback,
    markWritebackPrMerged,
    deleteFileState,
    getPullRequest,
    createFolder,
    createFile,
    getFile,
    updateFileContent,
    removeFile,
    getBranchTree,
    getBlobText,
    emitEvent,
  };
}

describe('refreshSyncedFolderBindingUseCase', () => {
  it('creates a file and its state (with the fresh content version) when a new blob appears', async () => {
    const s = setup({
      tree: [{ path: 'docs/new.md', type: 'blob', sha: 'a1', size: 10 }],
      states: [],
    });

    const summary = await refreshSyncedFolderBindingUseCase(s.deps, input);

    expect(summary).toEqual({
      filesAdded: 1,
      filesUpdated: 0,
      filesDeleted: 0,
      filesSkipped: 0,
      filesBehind: 0,
    });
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
      syncedContentVersion: 1,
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

  it('updates content and records the new tip sha and content version when a non-divergent tracked blob changed', async () => {
    const s = setup({
      tree: [{ path: 'docs/readme.md', type: 'blob', sha: 'new-sha', size: 10 }],
      states: [fileState('file-1', 'docs/readme.md', 'old-sha')],
      fileContentVersion: 1,
    });

    const summary = await refreshSyncedFolderBindingUseCase(s.deps, input);

    expect(summary).toEqual({
      filesAdded: 0,
      filesUpdated: 1,
      filesDeleted: 0,
      filesSkipped: 0,
      filesBehind: 0,
    });
    expect(s.getFile).toHaveBeenCalledWith('workspace-1', 'file-1');
    expect(s.updateFileContent).toHaveBeenCalledWith(
      'workspace-1',
      'file-1',
      { markdown: 'text-new-sha' },
      1,
      'user-1',
      undefined,
    );
    expect(s.syncFileState).toHaveBeenCalledWith('file-1', {
      tipSha: 'new-sha',
      syncedContentVersion: 2,
    });
    expect(s.createFile).not.toHaveBeenCalled();
  });

  it('does nothing when the tracked blob sha is unchanged', async () => {
    const s = setup({
      tree: [{ path: 'docs/readme.md', type: 'blob', sha: 'same-sha', size: 10 }],
      states: [fileState('file-1', 'docs/readme.md', 'same-sha')],
    });

    const summary = await refreshSyncedFolderBindingUseCase(s.deps, input);

    expect(summary).toEqual({
      filesAdded: 0,
      filesUpdated: 0,
      filesDeleted: 0,
      filesSkipped: 0,
      filesBehind: 0,
    });
    expect(s.getFile).not.toHaveBeenCalled();
    expect(s.updateFileContent).not.toHaveBeenCalled();
    expect(s.getBlobText).not.toHaveBeenCalled();
    expect(s.removeFile).not.toHaveBeenCalled();
  });

  it('marks the state BEHIND instead of overwriting when the local file was edited since the last sync', async () => {
    const s = setup({
      tree: [{ path: 'docs/readme.md', type: 'blob', sha: 'new-sha', size: 10 }],
      states: [fileState('file-1', 'docs/readme.md', 'old-sha', { syncedContentVersion: 1 })],
      fileContentVersion: 2,
    });

    const summary = await refreshSyncedFolderBindingUseCase(s.deps, input);

    expect(summary).toEqual({
      filesAdded: 0,
      filesUpdated: 0,
      filesDeleted: 0,
      filesSkipped: 0,
      filesBehind: 1,
    });
    expect(s.markFileStateDivergence).toHaveBeenCalledWith('file-1', 'BEHIND');
    expect(s.updateFileContent).not.toHaveBeenCalled();
    expect(s.syncFileState).not.toHaveBeenCalled();
  });

  it('no-ops on a blob whose state is already BEHIND, even if the sha changed again upstream', async () => {
    const s = setup({
      tree: [{ path: 'docs/readme.md', type: 'blob', sha: 'newer-sha', size: 10 }],
      states: [fileState('file-1', 'docs/readme.md', 'old-sha', { divergence: 'BEHIND' })],
    });

    const summary = await refreshSyncedFolderBindingUseCase(s.deps, input);

    expect(summary).toEqual({
      filesAdded: 0,
      filesUpdated: 0,
      filesDeleted: 0,
      filesSkipped: 0,
      filesBehind: 0,
    });
    expect(s.getFile).not.toHaveBeenCalled();
    expect(s.markFileStateDivergence).not.toHaveBeenCalled();
    expect(s.updateFileContent).not.toHaveBeenCalled();
  });

  it('leaves a DELETED (pending-deletion) file untouched even when the tip blob sha changes', async () => {
    const s = setup({
      tree: [{ path: 'docs/readme.md', type: 'blob', sha: 'newer-sha', size: 10 }],
      states: [fileState('file-1', 'docs/readme.md', 'old-sha', { divergence: 'DELETED' })],
    });

    const summary = await refreshSyncedFolderBindingUseCase(s.deps, input);

    expect(summary).toEqual({
      filesAdded: 0,
      filesUpdated: 0,
      filesDeleted: 0,
      filesSkipped: 0,
      filesBehind: 0,
    });
    expect(s.getFile).not.toHaveBeenCalled();
    expect(s.markFileStateDivergence).not.toHaveBeenCalled();
    expect(s.updateFileContent).not.toHaveBeenCalled();
    expect(s.removeFile).not.toHaveBeenCalled();
  });

  it('does not recreate a DELETED (pending-deletion) file whose path also disappears from the tree', async () => {
    const s = setup({
      tree: [],
      states: [fileState('file-1', 'docs/readme.md', 'old-sha', { divergence: 'DELETED' })],
    });

    const summary = await refreshSyncedFolderBindingUseCase(s.deps, input);

    expect(summary).toEqual({
      filesAdded: 0,
      filesUpdated: 0,
      filesDeleted: 0,
      filesSkipped: 1,
      filesBehind: 0,
    });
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

    expect(summary).toEqual({
      filesAdded: 0,
      filesUpdated: 0,
      filesDeleted: 1,
      filesSkipped: 0,
      filesBehind: 0,
    });
    expect(s.removeFile).toHaveBeenCalledTimes(1);
    expect(s.removeFile).toHaveBeenCalledWith('workspace-1', 'file-gone', 'user-1', undefined);
  });

  it('skips (does not delete) a divergent tracked file whose path disappeared from the tree', async () => {
    const s = setup({
      tree: [],
      states: [fileState('file-gone', 'docs/gone.md', 'g1', { divergence: 'EDITED' })],
    });

    const summary = await refreshSyncedFolderBindingUseCase(s.deps, input);

    expect(summary).toEqual({
      filesAdded: 0,
      filesUpdated: 0,
      filesDeleted: 0,
      filesSkipped: 1,
      filesBehind: 0,
    });
    expect(s.removeFile).not.toHaveBeenCalled();
  });

  it('skips a new blob larger than one megabyte without creating it', async () => {
    const s = setup({
      tree: [{ path: 'docs/big.md', type: 'blob', sha: 'big', size: 1024 * 1024 + 1 }],
      states: [],
    });

    const summary = await refreshSyncedFolderBindingUseCase(s.deps, input);

    expect(summary).toEqual({
      filesAdded: 0,
      filesUpdated: 0,
      filesDeleted: 0,
      filesSkipped: 1,
      filesBehind: 0,
    });
    expect(s.getBlobText).not.toHaveBeenCalled();
    expect(s.createFile).not.toHaveBeenCalled();
  });

  it('skips (does not delete or update) a tracked file whose blob grew past one megabyte', async () => {
    const s = setup({
      tree: [{ path: 'docs/readme.md', type: 'blob', sha: 'grown', size: 1024 * 1024 + 1 }],
      states: [fileState('file-1', 'docs/readme.md', 'old-sha')],
    });

    const summary = await refreshSyncedFolderBindingUseCase(s.deps, input);

    expect(summary).toEqual({
      filesAdded: 0,
      filesUpdated: 0,
      filesDeleted: 0,
      filesSkipped: 1,
      filesBehind: 0,
    });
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

  it('skips a state that is part of an open writeback pull request, even if its blob changed', async () => {
    const s = setup({
      tree: [{ path: 'docs/readme.md', type: 'blob', sha: 'new-sha', size: 10 }],
      states: [fileState('file-1', 'docs/readme.md', 'old-sha', { writebackPrId: 'pr-1' })],
    });

    const summary = await refreshSyncedFolderBindingUseCase(s.deps, input);

    expect(summary.filesUpdated).toBe(0);
    expect(s.updateFileContent).not.toHaveBeenCalled();
    expect(s.syncFileState).not.toHaveBeenCalled();
  });

  it('does not self-heal when the open writeback pr is not yet merged', async () => {
    const s = setup({
      openWritebackPrs: [writebackPr()],
      pullRequestStatus: { merged: false, mergeCommitSha: null, state: 'open' },
    });

    await refreshSyncedFolderBindingUseCase(s.deps, input);

    expect(s.getPullRequest).toHaveBeenCalledWith(42, 'acme', 'docs', 7);
    expect(s.markWritebackPrMerged).not.toHaveBeenCalled();
  });

  it('self-heals a merged writeback pr before the normal diff, clearing its file states', async () => {
    const s = setup({
      openWritebackPrs: [writebackPr()],
      pullRequestStatus: { merged: true, mergeCommitSha: 'merge-sha', state: 'closed' },
      writebackPrFileStates: [
        fileState('file-1', 'docs/readme.md', 'old-sha', {
          divergence: 'EDITED',
          writebackPrId: 'pr-1',
          writebackContentVersion: 4,
        }),
      ],
      mergeCommitTree: [{ path: 'docs/readme.md', type: 'blob', sha: 'merged-sha', size: 10 }],
      tree: [],
      states: [],
    });

    await refreshSyncedFolderBindingUseCase(s.deps, input);

    expect(s.syncFileState).toHaveBeenCalledWith('file-1', {
      tipSha: 'merged-sha',
      syncedContentVersion: 4,
    });
    expect(s.clearFileStateWriteback).toHaveBeenCalledWith('file-1');
    expect(s.markWritebackPrMerged).toHaveBeenCalledWith('pr-1');
    expect(s.emitEvent).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'sync.fileState.changed', workspaceId: 'workspace-1' }),
    );
  });

  it('throws when a self-healed writeback pr is reported merged without a merge commit sha', async () => {
    const s = setup({
      openWritebackPrs: [writebackPr()],
      pullRequestStatus: { merged: true, mergeCommitSha: null, state: 'closed' },
    });

    await expect(refreshSyncedFolderBindingUseCase(s.deps, input)).rejects.toThrow(
      /merge commit sha/i,
    );
  });
});
