import { ConflictException, NotFoundException } from '@nestjs/common';
import type { RepoConnection, SyncedFileState, SyncedFolderBinding } from '@prisma/client';

import type { FileWithContentDto } from '@mellon/shared';

import type { GithubTreeEntry } from '../../../../../../github-app/types';
import { pullSyncedFileUseCase, type PullSyncedFileDeps } from '../pull-synced-file.use-case';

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

function fileState(overrides: Partial<SyncedFileState> = {}): SyncedFileState {
  return {
    id: 'state-1',
    bindingId: 'binding-1',
    fileId: 'file-1',
    repoPath: 'docs/readme.md',
    tipSha: 'old-sha',
    divergence: 'NONE',
    syncedContentVersion: 1,
    writebackPrId: null,
    writebackContentVersion: null,
    createdAt: new Date(ISO),
    updatedAt: new Date(ISO),
    ...overrides,
  };
}

function fileWithContent(overrides: Partial<FileWithContentDto> = {}): FileWithContentDto {
  return {
    id: 'file-1',
    name: 'readme.md',
    type: 'MARKDOWN',
    folderId: 'folder-root',
    sortOrder: 0,
    contentVersion: 1,
    content: { markdown: 'local edits' },
    createdAt: ISO,
    updatedAt: ISO,
    ...overrides,
  };
}

const input = { workspaceId: 'workspace-1', fileId: 'file-1', actorUserId: 'user-1' };

type SetupOptions = {
  state?: SyncedFileState | null;
  binding?: SyncedFolderBinding | null;
  connection?: RepoConnection | null;
  current?: FileWithContentDto;
  tree?: GithubTreeEntry[];
};

function setup(options: SetupOptions = {}) {
  const findFileStateByFileId = jest
    .fn()
    .mockResolvedValue(options.state === undefined ? fileState() : options.state);
  const findBindingByWorkspaceAndId = jest
    .fn()
    .mockResolvedValue(options.binding === undefined ? binding : options.binding);
  const findByWorkspaceAndId = jest
    .fn()
    .mockResolvedValue(options.connection === undefined ? connection : options.connection);
  const syncFileState = jest.fn().mockResolvedValue(undefined);
  const getFile = jest
    .fn()
    .mockResolvedValue(options.current ?? fileWithContent({ contentVersion: 2 }));
  const updateFileContent = jest
    .fn()
    .mockImplementation((_ws: string, id: string) =>
      Promise.resolve(
        fileWithContent({ id, contentVersion: 3, content: { markdown: 'from-repo' } }),
      ),
    );
  const getBranchTree = jest
    .fn()
    .mockResolvedValue(
      options.tree ?? [{ path: 'docs/readme.md', type: 'blob', sha: 'new-sha', size: 10 }],
    );
  const getBlobText = jest.fn((_i: number, _o: string, _r: string, sha: string) =>
    Promise.resolve(`text-${sha}`),
  );

  const deps: PullSyncedFileDeps = {
    repository: {
      findFileStateByFileId,
      findBindingByWorkspaceAndId,
      findByWorkspaceAndId,
      syncFileState,
    },
    getFile,
    updateFileContent,
    getBranchTree,
    getBlobText,
  };

  return {
    deps,
    findFileStateByFileId,
    findBindingByWorkspaceAndId,
    findByWorkspaceAndId,
    syncFileState,
    getFile,
    updateFileContent,
    getBranchTree,
    getBlobText,
  };
}

describe('pullSyncedFileUseCase', () => {
  it('re-fetches the blob and overwrites the file when the state is EDITED', async () => {
    const s = setup({ current: fileWithContent({ contentVersion: 2 }) });

    const result = await pullSyncedFileUseCase(s.deps, input);

    expect(s.getBlobText).toHaveBeenCalledWith(42, 'acme', 'docs', 'new-sha');
    expect(s.updateFileContent).toHaveBeenCalledWith(
      'workspace-1',
      'file-1',
      { markdown: 'text-new-sha' },
      2,
      'user-1',
      undefined,
    );
    expect(s.syncFileState).toHaveBeenCalledWith('file-1', {
      tipSha: 'new-sha',
      syncedContentVersion: 3,
    });
    expect(result.fileState.divergence).toBe('none');
    expect(result.fileState.tipSha).toBe('new-sha');
    expect(result.file.contentVersion).toBe(3);
  });

  it('pulls when the stored state is BEHIND even if the content version matches', async () => {
    const s = setup({
      state: fileState({ divergence: 'BEHIND' }),
      current: fileWithContent({ contentVersion: 1 }),
    });

    await pullSyncedFileUseCase(s.deps, input);

    expect(s.updateFileContent).toHaveBeenCalled();
  });

  it('rejects with 409 when there is nothing to pull', async () => {
    const s = setup({ current: fileWithContent({ contentVersion: 1 }) });

    await expect(pullSyncedFileUseCase(s.deps, input)).rejects.toBeInstanceOf(ConflictException);
    expect(s.updateFileContent).not.toHaveBeenCalled();
  });

  it('rejects with 404 when the file has no synced file state', async () => {
    const s = setup({ state: null });

    await expect(pullSyncedFileUseCase(s.deps, input)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects when the blob no longer exists on the branch', async () => {
    const s = setup({ tree: [] });

    await expect(pullSyncedFileUseCase(s.deps, input)).rejects.toThrow(/no longer exists on main/);
  });

  it('rejects with 409 when the file is part of an open writeback pull request', async () => {
    const s = setup({ state: fileState({ writebackPrId: 'pr-1' }) });

    await expect(pullSyncedFileUseCase(s.deps, input)).rejects.toBeInstanceOf(ConflictException);
    expect(s.updateFileContent).not.toHaveBeenCalled();
  });
});
