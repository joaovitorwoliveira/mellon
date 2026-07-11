import type { SyncedFolderBinding } from '@prisma/client';

import { listSyncedFolderBindingsUseCase } from '../list-synced-folder-bindings.use-case';

const binding: SyncedFolderBinding = {
  id: 'binding-1',
  repoConnectionId: 'connection-1',
  folderId: 'folder-1',
  repoPath: 'docs',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

describe('listSyncedFolderBindingsUseCase', () => {
  it('maps the workspace bindings to transport DTOs', async () => {
    const findBindingsByWorkspace = jest.fn().mockResolvedValue([binding]);

    const result = await listSyncedFolderBindingsUseCase(
      { repository: { findBindingsByWorkspace } },
      'workspace-1',
    );

    expect(findBindingsByWorkspace).toHaveBeenCalledWith('workspace-1');
    expect(result).toEqual([
      {
        id: 'binding-1',
        repoConnectionId: 'connection-1',
        folderId: 'folder-1',
        repoPath: 'docs',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ]);
  });
});
