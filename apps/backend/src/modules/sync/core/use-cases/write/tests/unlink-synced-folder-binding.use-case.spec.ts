import { NotFoundException } from '@nestjs/common';
import type { SyncedFolderBinding } from '@prisma/client';

import { unlinkSyncedFolderBindingUseCase } from '../unlink-synced-folder-binding.use-case';

const existing: SyncedFolderBinding = {
  id: 'binding-1',
  repoConnectionId: 'connection-1',
  folderId: 'folder-root',
  repoPath: 'docs',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

describe('unlinkSyncedFolderBindingUseCase', () => {
  it('deletes a binding that belongs to the workspace', async () => {
    const deleteBinding = jest.fn().mockResolvedValue(undefined);

    await unlinkSyncedFolderBindingUseCase(
      {
        repository: {
          findBindingByWorkspaceAndId: jest.fn().mockResolvedValue(existing),
          deleteBinding,
        },
      },
      { workspaceId: 'workspace-1', id: 'binding-1' },
    );

    expect(deleteBinding).toHaveBeenCalledWith('binding-1');
  });

  it('rejects when the binding does not belong to the workspace', async () => {
    const deleteBinding = jest.fn();

    await expect(
      unlinkSyncedFolderBindingUseCase(
        {
          repository: {
            findBindingByWorkspaceAndId: jest.fn().mockResolvedValue(null),
            deleteBinding,
          },
        },
        { workspaceId: 'workspace-1', id: 'gone' },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(deleteBinding).not.toHaveBeenCalled();
  });
});
