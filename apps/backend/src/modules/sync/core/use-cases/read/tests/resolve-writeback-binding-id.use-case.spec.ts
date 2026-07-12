import { NotFoundException } from '@nestjs/common';
import type { SyncedFileState, SyncedFolderBinding } from '@prisma/client';

import type { FileDto, FolderDto } from '@mellon/shared';

import {
  resolveWritebackBindingIdUseCase,
  type ResolveWritebackBindingIdDeps,
} from '../resolve-writeback-binding-id.use-case';

const ISO = '2026-01-01T00:00:00.000Z';

function fileState(overrides: Partial<SyncedFileState> = {}): SyncedFileState {
  return {
    id: 'state-1',
    bindingId: 'binding-1',
    fileId: 'file-1',
    repoPath: 'docs/readme.md',
    tipSha: 'sha-1',
    divergence: 'EDITED',
    syncedContentVersion: 1,
    writebackPrId: null,
    writebackContentVersion: null,
    createdAt: new Date(ISO),
    updatedAt: new Date(ISO),
    ...overrides,
  };
}

function binding(id: string, folderId: string): SyncedFolderBinding {
  return {
    id,
    repoConnectionId: 'connection-1',
    folderId,
    repoPath: 'docs',
    createdAt: new Date(ISO),
    updatedAt: new Date(ISO),
  };
}

function folderDto(id: string, name: string, parentId: string | null): FolderDto {
  return { id, name, parentId, sortOrder: 0, createdAt: ISO, updatedAt: ISO };
}

function fileDto(id: string, folderId: string): FileDto {
  return {
    id,
    name: `${id}.md`,
    type: 'MARKDOWN',
    folderId,
    sortOrder: 0,
    contentVersion: 1,
    createdAt: ISO,
    updatedAt: ISO,
  };
}

type SetupOptions = {
  state?: SyncedFileState | null;
  bindings?: SyncedFolderBinding[];
  filesByBinding?: Record<string, FileDto[]>;
};

function setup(options: SetupOptions = {}) {
  const findFileStateByFileId = jest.fn().mockResolvedValue(options.state ?? null);
  const findBindingsByWorkspace = jest.fn().mockResolvedValue(options.bindings ?? []);
  const getFolderSubtree = jest
    .fn()
    .mockImplementation((_ws: string, rootId: string) =>
      Promise.resolve([folderDto(rootId, 'root', null)]),
    );
  const listFilesByFolderIds = jest.fn().mockImplementation((_ws: string, folderIds: string[]) => {
    const rootId = folderIds[0];
    return Promise.resolve(options.filesByBinding?.[rootId ?? ''] ?? []);
  });

  const deps: ResolveWritebackBindingIdDeps = {
    repository: { findFileStateByFileId, findBindingsByWorkspace },
    getFolderSubtree,
    listFilesByFolderIds,
  };

  return {
    deps,
    findFileStateByFileId,
    findBindingsByWorkspace,
    getFolderSubtree,
    listFilesByFolderIds,
  };
}

const input = { workspaceId: 'workspace-1', fileId: 'file-1' };

describe('resolveWritebackBindingIdUseCase', () => {
  it('returns the binding id from a persisted synced file state without scanning bindings', async () => {
    const s = setup({ state: fileState({ bindingId: 'binding-persisted' }) });

    const result = await resolveWritebackBindingIdUseCase(s.deps, input);

    expect(result).toBe('binding-persisted');
    expect(s.findBindingsByWorkspace).not.toHaveBeenCalled();
  });

  it('falls back to scanning bindings for a derived ADDED file with no persisted state', async () => {
    const s = setup({
      state: null,
      bindings: [binding('binding-a', 'folder-a'), binding('binding-b', 'folder-b')],
      filesByBinding: { 'folder-b': [fileDto('file-1', 'folder-b')] },
    });

    const result = await resolveWritebackBindingIdUseCase(s.deps, input);

    expect(result).toBe('binding-b');
  });

  it('rejects with 404 when the file is not tracked by any binding', async () => {
    const s = setup({
      state: null,
      bindings: [binding('binding-a', 'folder-a')],
      filesByBinding: {},
    });

    await expect(resolveWritebackBindingIdUseCase(s.deps, input)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
