import { NotFoundException } from '@nestjs/common';
import type { File } from '@prisma/client';

import { getFileUseCase } from '../get-file.use-case';

const file: File = {
  id: 'file-1',
  name: 'note.md',
  type: 'MARKDOWN',
  folderId: null,
  workspaceId: 'workspace-1',
  createdById: 'user-1',
  content: { text: 'hello' },
  contentVersion: 1,
  searchText: 'hello',
  sortOrder: 0,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

describe('getFileUseCase', () => {
  it('returns the file with its content', async () => {
    const findById = jest.fn().mockResolvedValue(file);

    const result = await getFileUseCase(
      { repository: { findById } },
      { workspaceId: 'workspace-1', id: 'file-1' },
    );

    expect(findById).toHaveBeenCalledWith('workspace-1', 'file-1');
    expect(result.content).toEqual({ text: 'hello' });
  });

  it('rejects a missing or non-owned file', async () => {
    await expect(
      getFileUseCase(
        { repository: { findById: jest.fn().mockResolvedValue(null) } },
        { workspaceId: 'workspace-1', id: 'gone' },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
