import { NotFoundException } from '@nestjs/common';
import type { Folder } from '@prisma/client';

import { getFolderUseCase } from '../get-folder.use-case';

const folder: Folder = {
  id: 'folder-1',
  name: 'Docs',
  parentId: null,
  workspaceId: 'workspace-1',
  createdById: 'user-1',
  sortOrder: 0,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-02T00:00:00.000Z'),
};

describe('getFolderUseCase', () => {
  it('returns the folder scoped to its owner', async () => {
    const findById = jest.fn().mockResolvedValue(folder);

    const result = await getFolderUseCase(
      { repository: { findById } },
      { workspaceId: 'workspace-1', id: 'folder-1' },
    );

    expect(findById).toHaveBeenCalledWith('workspace-1', 'folder-1');
    expect(result.id).toBe('folder-1');
    expect(result.createdAt).toBe('2026-01-01T00:00:00.000Z');
  });

  it('rejects a missing or non-owned folder', async () => {
    await expect(
      getFolderUseCase(
        { repository: { findById: jest.fn().mockResolvedValue(null) } },
        { workspaceId: 'workspace-1', id: 'gone' },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
