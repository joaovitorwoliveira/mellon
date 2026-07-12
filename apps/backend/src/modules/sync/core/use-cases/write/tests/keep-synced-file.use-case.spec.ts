import { ConflictException, NotFoundException } from '@nestjs/common';
import type { SyncedFileState } from '@prisma/client';

import { keepSyncedFileUseCase, type KeepSyncedFileDeps } from '../keep-synced-file.use-case';

const ISO = '2026-01-01T00:00:00.000Z';

function fileState(overrides: Partial<SyncedFileState> = {}): SyncedFileState {
  return {
    id: 'state-1',
    bindingId: 'binding-1',
    fileId: 'file-1',
    repoPath: 'docs/readme.md',
    tipSha: 'old-sha',
    divergence: 'BEHIND',
    syncedContentVersion: 1,
    writebackPrId: null,
    writebackContentVersion: null,
    createdAt: new Date(ISO),
    updatedAt: new Date(ISO),
    ...overrides,
  };
}

const input = { workspaceId: 'workspace-1', fileId: 'file-1' };

function setup(state: SyncedFileState | null | undefined = fileState()) {
  const findFileStateByFileId = jest.fn().mockResolvedValue(state);
  const markFileStateDivergence = jest.fn().mockResolvedValue(undefined);

  const deps: KeepSyncedFileDeps = {
    repository: { findFileStateByFileId, markFileStateDivergence },
  };

  return { deps, findFileStateByFileId, markFileStateDivergence };
}

describe('keepSyncedFileUseCase', () => {
  it('flips a BEHIND state back to EDITED, leaving tipSha and syncedContentVersion untouched', async () => {
    const s = setup();

    const result = await keepSyncedFileUseCase(s.deps, input);

    expect(s.markFileStateDivergence).toHaveBeenCalledWith('file-1', 'EDITED');
    expect(result).toEqual({
      fileId: 'file-1',
      bindingId: 'binding-1',
      repoPath: 'docs/readme.md',
      tipSha: 'old-sha',
      divergence: 'edited',
      writebackPr: null,
    });
  });

  it('rejects with 409 when the state is not BEHIND', async () => {
    const s = setup(fileState({ divergence: 'EDITED' }));

    await expect(keepSyncedFileUseCase(s.deps, input)).rejects.toBeInstanceOf(ConflictException);
    expect(s.markFileStateDivergence).not.toHaveBeenCalled();
  });

  it('rejects with 404 when the file has no synced file state', async () => {
    const s = setup(null);

    await expect(keepSyncedFileUseCase(s.deps, input)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects with 409 when the file is part of an open writeback pull request', async () => {
    const s = setup(fileState({ writebackPrId: 'pr-1' }));

    await expect(keepSyncedFileUseCase(s.deps, input)).rejects.toBeInstanceOf(ConflictException);
    expect(s.markFileStateDivergence).not.toHaveBeenCalled();
  });
});
