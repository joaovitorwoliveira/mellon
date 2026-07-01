import { NotFoundException } from '@nestjs/common';
import type { Folder } from '@prisma/client';
import { updateFolderUseCase } from '../update-folder.use-case';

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

describe('updateFolderUseCase', () => {
  it('updates name and sortOrder of an owned folder', async () => {
    const findById = jest.fn().mockResolvedValue(folder);
    const update = jest
      .fn()
      .mockResolvedValue({ ...folder, name: 'Renamed', sortOrder: 3 });

    const result = await updateFolderUseCase(
      { repository: { findById, update } },
      {
        workspaceId: 'workspace-1',
        id: 'folder-1',
        name: 'Renamed',
        sortOrder: 3,
        actorUserId: 'user-1',
      },
    );

    expect(update).toHaveBeenCalledWith('folder-1', {
      name: 'Renamed',
      sortOrder: 3,
    });
    expect(result.name).toBe('Renamed');
  });

  it('rejects a missing folder before updating', async () => {
    const update = jest.fn();

    await expect(
      updateFolderUseCase(
        {
          repository: { findById: jest.fn().mockResolvedValue(null), update },
        },
        {
          workspaceId: 'workspace-1',
          id: 'gone',
          name: 'x',
          actorUserId: 'user-1',
        },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(update).not.toHaveBeenCalled();
  });
});
