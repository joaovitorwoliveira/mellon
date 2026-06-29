import { NotFoundException } from '@nestjs/common';
import type { File } from '@prisma/client';
import { updateFileUseCase } from '../update-file.use-case';

const file: File = {
  id: 'file-1',
  name: 'note.txt',
  type: 'TEXT',
  folderId: null,
  workspaceId: 'workspace-1',
  createdById: 'user-1',
  content: { text: '' },
  sortOrder: 0,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

describe('updateFileUseCase', () => {
  it('updates name and sortOrder of an owned file', async () => {
    const findById = jest.fn().mockResolvedValue(file);
    const update = jest
      .fn()
      .mockResolvedValue({ ...file, name: 'renamed.txt', sortOrder: 2 });

    const result = await updateFileUseCase(
      { repository: { findById, update } },
      { workspaceId: 'workspace-1', id: 'file-1', name: 'renamed.txt', sortOrder: 2 },
    );

    expect(update).toHaveBeenCalledWith('file-1', {
      name: 'renamed.txt',
      sortOrder: 2,
    });
    expect(result.name).toBe('renamed.txt');
  });

  it('rejects a missing file', async () => {
    const update = jest.fn();

    await expect(
      updateFileUseCase(
        { repository: { findById: jest.fn().mockResolvedValue(null), update } },
        { workspaceId: 'workspace-1', id: 'gone', name: 'x' },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(update).not.toHaveBeenCalled();
  });
});
