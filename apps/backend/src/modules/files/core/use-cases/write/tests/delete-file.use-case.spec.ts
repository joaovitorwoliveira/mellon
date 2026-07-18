import { NotFoundException } from '@nestjs/common';
import type { File } from '@prisma/client';

import { deleteFileUseCase } from '../delete-file.use-case';

const file: File = {
  id: 'file-1',
  name: 'note.md',
  type: 'MARKDOWN',
  folderId: null,
  workspaceId: 'workspace-1',
  createdById: 'user-1',
  content: { markdown: '' },
  contentVersion: 1,
  searchText: null,
  sortOrder: 0,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

describe('deleteFileUseCase', () => {
  it('deletes an owned file', async () => {
    const findById = jest.fn().mockResolvedValue(file);
    const del = jest.fn().mockResolvedValue(undefined);

    await deleteFileUseCase(
      { repository: { findById, delete: del } },
      { workspaceId: 'workspace-1', id: 'file-1', actorUserId: 'user-1' },
    );

    expect(del).toHaveBeenCalledWith('file-1');
  });

  it('rejects a missing file before deleting', async () => {
    const del = jest.fn();

    await expect(
      deleteFileUseCase(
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
