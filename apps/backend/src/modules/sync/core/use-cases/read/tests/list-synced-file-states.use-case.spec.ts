import type { SyncedFileState } from '@prisma/client';

import { listSyncedFileStatesUseCase } from '../list-synced-file-states.use-case';

const state: SyncedFileState = {
  id: 'state-1',
  bindingId: 'binding-1',
  fileId: 'file-1',
  repoPath: 'docs/readme.md',
  tipSha: 'sha-1',
  divergence: 'NONE',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

describe('listSyncedFileStatesUseCase', () => {
  it('maps the workspace file states to transport DTOs', async () => {
    const findFileStatesByWorkspace = jest.fn().mockResolvedValue([state]);

    const result = await listSyncedFileStatesUseCase(
      { repository: { findFileStatesByWorkspace } },
      'workspace-1',
    );

    expect(findFileStatesByWorkspace).toHaveBeenCalledWith('workspace-1');
    expect(result).toEqual([
      {
        fileId: 'file-1',
        bindingId: 'binding-1',
        repoPath: 'docs/readme.md',
        tipSha: 'sha-1',
        divergence: 'none',
      },
    ]);
  });
});
