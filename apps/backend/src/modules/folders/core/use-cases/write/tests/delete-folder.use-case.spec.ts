import { NotFoundException } from '@nestjs/common';
import type { Folder } from '@prisma/client';

import { deleteFolderUseCase } from '../delete-folder.use-case';

const folder: Folder = {
  id: 'folder-1',
  name: 'Docs',
  parentId: null,
  workspaceId: 'workspace-1',
  createdById: 'user-1',
  sortOrder: 0,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

describe('deleteFolderUseCase', () => {
  it('deletes an owned folder', async () => {
    const findById = jest.fn().mockResolvedValue(folder);
    const del = jest.fn().mockResolvedValue(undefined);

    await deleteFolderUseCase(
      { repository: { findById, delete: del } },
      { workspaceId: 'workspace-1', id: 'folder-1', actorUserId: 'user-1' },
    );

    expect(del).toHaveBeenCalledWith('folder-1');
  });

  it('rejects a missing folder before deleting', async () => {
    const del = jest.fn();

    await expect(
      deleteFolderUseCase(
        {
          repository: {
            findById: jest.fn().mockResolvedValue(null),
            delete: del,
          },
        },
        { workspaceId: 'workspace-1', id: 'gone', actorUserId: 'user-1' },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(del).not.toHaveBeenCalled();
  });
});
