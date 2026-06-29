import { NotFoundException } from '@nestjs/common';
import type { Folder } from '@prisma/client';
import { deleteFolderUseCase } from '../delete-folder.use-case';

const folder: Folder = {
  id: 'folder-1',
  name: 'Docs',
  parentId: null,
  ownerId: 'owner-1',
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
      { ownerId: 'owner-1', id: 'folder-1' },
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
        { ownerId: 'owner-1', id: 'gone' },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(del).not.toHaveBeenCalled();
  });
});
