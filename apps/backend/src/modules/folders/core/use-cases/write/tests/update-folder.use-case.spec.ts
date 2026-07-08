import { ConflictException, NotFoundException } from '@nestjs/common';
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
    const update = jest.fn().mockResolvedValue({ ...folder, name: 'Renamed', sortOrder: 3 });
    const findManyByParent = jest.fn().mockResolvedValue([]);

    const result = await updateFolderUseCase(
      { repository: { findById, update, findManyByParent } },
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
          repository: {
            findById: jest.fn().mockResolvedValue(null),
            update,
            findManyByParent: jest.fn(),
          },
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

  it('rejects a name that collides with a sibling other than itself', async () => {
    const update = jest.fn();
    const findById = jest.fn().mockResolvedValue(folder);
    const findManyByParent = jest.fn().mockResolvedValue([
      { ...folder, id: 'folder-1', name: 'Docs' },
      { ...folder, id: 'folder-2', name: 'Renamed' },
    ]);

    await expect(
      updateFolderUseCase(
        { repository: { findById, update, findManyByParent } },
        {
          workspaceId: 'workspace-1',
          id: 'folder-1',
          name: 'Renamed',
          actorUserId: 'user-1',
        },
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(update).not.toHaveBeenCalled();
  });
});
