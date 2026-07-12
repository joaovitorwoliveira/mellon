import type { SyncedFileState, SyncedFolderBinding, WritebackPr } from '@prisma/client';

import type { FileDto, FolderDto } from '@mellon/shared';

import type { FileContentVersionRecord } from '../../../../../files/types';
import {
  listSyncedFileStatesUseCase,
  type ListSyncedFileStatesDeps,
} from '../list-synced-file-states.use-case';

const ISO = '2026-01-01T00:00:00.000Z';

function fileState(overrides: Partial<SyncedFileState> = {}): SyncedFileState {
  return {
    id: 'state-1',
    bindingId: 'binding-1',
    fileId: 'file-1',
    repoPath: 'docs/readme.md',
    tipSha: 'sha-1',
    divergence: 'NONE',
    syncedContentVersion: 1,
    writebackPrId: null,
    writebackContentVersion: null,
    createdAt: new Date(ISO),
    updatedAt: new Date(ISO),
    ...overrides,
  };
}

const binding: SyncedFolderBinding = {
  id: 'binding-1',
  repoConnectionId: 'connection-1',
  folderId: 'folder-root',
  repoPath: 'docs',
  createdAt: new Date(ISO),
  updatedAt: new Date(ISO),
};

function folderDto(id: string, name: string, parentId: string | null): FolderDto {
  return { id, name, parentId, sortOrder: 0, createdAt: ISO, updatedAt: ISO };
}

function fileDto(id: string, name: string, type: FileDto['type'], folderId: string): FileDto {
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
  states?: SyncedFileState[];
  bindings?: SyncedFolderBinding[];
  contentVersions?: FileContentVersionRecord[];
  subtreeFolders?: FolderDto[];
  subtreeFiles?: FileDto[];
  writebackPrs?: WritebackPr[];
};

function setup(options: SetupOptions = {}) {
  const findFileStatesByWorkspace = jest.fn().mockResolvedValue(options.states ?? []);
  const findBindingsByWorkspace = jest.fn().mockResolvedValue(options.bindings ?? []);
  const getFolderSubtree = jest.fn().mockResolvedValue(options.subtreeFolders ?? []);
  const listFilesByFolderIds = jest.fn().mockResolvedValue(options.subtreeFiles ?? []);
  const getFileContentVersions = jest.fn().mockResolvedValue(options.contentVersions ?? []);
  const findWritebackPrsByIds = jest.fn().mockResolvedValue(options.writebackPrs ?? []);

  const deps: ListSyncedFileStatesDeps = {
    repository: { findFileStatesByWorkspace, findBindingsByWorkspace, findWritebackPrsByIds },
    getFolderSubtree,
    listFilesByFolderIds,
    getFileContentVersions,
  };

  return {
    deps,
    findFileStatesByWorkspace,
    findBindingsByWorkspace,
    getFolderSubtree,
    listFilesByFolderIds,
    getFileContentVersions,
    findWritebackPrsByIds,
  };
}

describe('listSyncedFileStatesUseCase', () => {
  it('maps a persisted file state to its transport DTO unchanged when not diverged', async () => {
    const s = setup({
      states: [fileState()],
      contentVersions: [{ id: 'file-1', contentVersion: 1 }],
    });

    const result = await listSyncedFileStatesUseCase(s.deps, 'workspace-1');

    expect(result).toEqual([
      {
        fileId: 'file-1',
        bindingId: 'binding-1',
        repoPath: 'docs/readme.md',
        tipSha: 'sha-1',
        divergence: 'none',
        writebackPr: null,
      },
    ]);
  });

  it('derives EDITED when the live content version outran the last synced version', async () => {
    const s = setup({
      states: [fileState({ syncedContentVersion: 1 })],
      contentVersions: [{ id: 'file-1', contentVersion: 2 }],
    });

    const result = await listSyncedFileStatesUseCase(s.deps, 'workspace-1');

    expect(result[0]?.divergence).toBe('edited');
  });

  it('keeps a stored BEHIND divergence as-is regardless of content version', async () => {
    const s = setup({
      states: [fileState({ divergence: 'BEHIND', syncedContentVersion: 1 })],
      contentVersions: [{ id: 'file-1', contentVersion: 1 }],
    });

    const result = await listSyncedFileStatesUseCase(s.deps, 'workspace-1');

    expect(result[0]?.divergence).toBe('behind');
  });

  it('synthesizes an ADDED state for a new md/txt file under a bound folder with no persisted state', async () => {
    const s = setup({
      states: [],
      bindings: [binding],
      subtreeFolders: [folderDto('folder-root', 'Docs', null)],
      subtreeFiles: [fileDto('file-new', 'new.md', 'MARKDOWN', 'folder-root')],
    });

    const result = await listSyncedFileStatesUseCase(s.deps, 'workspace-1');

    expect(result).toEqual([
      {
        fileId: 'file-new',
        bindingId: 'binding-1',
        repoPath: 'docs/new.md',
        tipSha: '',
        divergence: 'added',
        writebackPr: null,
      },
    ]);
  });

  it('does not synthesize an ADDED state for a file that already has a persisted state', async () => {
    const s = setup({
      states: [fileState()],
      contentVersions: [{ id: 'file-1', contentVersion: 1 }],
      bindings: [binding],
      subtreeFolders: [folderDto('folder-root', 'Docs', null)],
      subtreeFiles: [fileDto('file-1', 'readme.md', 'MARKDOWN', 'folder-root')],
    });

    const result = await listSyncedFileStatesUseCase(s.deps, 'workspace-1');

    expect(result).toHaveLength(1);
    expect(result[0]?.divergence).toBe('none');
  });

  it('batches content version lookups once instead of hydrating each row', async () => {
    const s = setup({
      states: [fileState({ fileId: 'file-1' }), fileState({ fileId: 'file-2', id: 'state-2' })],
      contentVersions: [
        { id: 'file-1', contentVersion: 1 },
        { id: 'file-2', contentVersion: 1 },
      ],
    });

    await listSyncedFileStatesUseCase(s.deps, 'workspace-1');

    expect(s.getFileContentVersions).toHaveBeenCalledTimes(1);
    expect(s.getFileContentVersions).toHaveBeenCalledWith(['file-1', 'file-2']);
  });

  it('threads the writeback pr ref for a state that has an open pr', async () => {
    const pr: WritebackPr = {
      id: 'pr-1',
      bindingId: 'binding-1',
      number: 7,
      headBranch: 'mellon-writeback/binding-1/1-abcdef',
      htmlUrl: 'https://github.com/acme/repo/pull/7',
      baseSha: 'base-sha',
      status: 'OPEN',
      createdById: 'user-1',
      createdAt: new Date(ISO),
      updatedAt: new Date(ISO),
    };
    const s = setup({
      states: [fileState({ writebackPrId: 'pr-1' })],
      contentVersions: [{ id: 'file-1', contentVersion: 1 }],
      writebackPrs: [pr],
    });

    const result = await listSyncedFileStatesUseCase(s.deps, 'workspace-1');

    expect(s.findWritebackPrsByIds).toHaveBeenCalledWith(['pr-1']);
    expect(result[0]?.writebackPr).toEqual({
      id: 'pr-1',
      number: 7,
      htmlUrl: 'https://github.com/acme/repo/pull/7',
    });
  });
});
