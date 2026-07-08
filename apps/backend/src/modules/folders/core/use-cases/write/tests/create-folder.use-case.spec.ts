import { ConflictException, NotFoundException } from '@nestjs/common';
import type { Folder } from '@prisma/client';

import { createFolderUseCase } from '../create-folder.use-case';

const created: Folder = {
  id: 'folder-1',
  name: 'Docs',
  parentId: null,
  workspaceId: 'workspace-1',
  createdById: 'user-1',
  sortOrder: 0,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

describe('createFolderUseCase', () => {
  it('creates a root folder without checking a parent', async () => {
    const findById = jest.fn();
    const create = jest.fn().mockResolvedValue(created);
    const findManyByParent = jest.fn().mockResolvedValue([]);

    const result = await createFolderUseCase(
      { repository: { findById, create, findManyByParent } },
      { workspaceId: 'workspace-1', createdById: 'user-1', name: 'Docs' },
    );

    expect(findById).not.toHaveBeenCalled();
    expect(findManyByParent).toHaveBeenCalledWith('workspace-1', null);
    expect(create).toHaveBeenCalledWith({
      workspaceId: 'workspace-1',
      createdById: 'user-1',
      name: 'Docs',
      parentId: null,
    });
    expect(result.id).toBe('folder-1');
  });

  it('verifies the parent exists before creating a nested folder', async () => {
    const findById = jest.fn().mockResolvedValue({ ...created, id: 'parent' });
    const create = jest.fn().mockResolvedValue({ ...created, parentId: 'parent' });
    const findManyByParent = jest.fn().mockResolvedValue([]);

    await createFolderUseCase(
      { repository: { findById, create, findManyByParent } },
      {
        workspaceId: 'workspace-1',
        createdById: 'user-1',
        name: 'Sub',
        parentId: 'parent',
      },
    );

    expect(findById).toHaveBeenCalledWith('workspace-1', 'parent');
    expect(create).toHaveBeenCalledWith({
      workspaceId: 'workspace-1',
      createdById: 'user-1',
      name: 'Sub',
      parentId: 'parent',
    });
  });

  it('rejects when the parent is missing or non-owned', async () => {
    const create = jest.fn();

    await expect(
      createFolderUseCase(
        {
          repository: {
            findById: jest.fn().mockResolvedValue(null),
            create,
            findManyByParent: jest.fn(),
          },
        },
        {
          workspaceId: 'workspace-1',
          createdById: 'user-1',
          name: 'Sub',
          parentId: 'gone',
        },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(create).not.toHaveBeenCalled();
  });

  it('rejects a name that collides with a sibling in the same parent', async () => {
    const create = jest.fn();
    const findManyByParent = jest.fn().mockResolvedValue([{ ...created, name: 'Docs' }]);

    await expect(
      createFolderUseCase(
        {
          repository: { findById: jest.fn(), create, findManyByParent },
        },
        { workspaceId: 'workspace-1', createdById: 'user-1', name: 'Docs' },
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(create).not.toHaveBeenCalled();
  });
});
