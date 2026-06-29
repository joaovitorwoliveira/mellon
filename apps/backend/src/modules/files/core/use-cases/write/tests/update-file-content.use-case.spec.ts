import { NotFoundException } from '@nestjs/common';
import type { File } from '@prisma/client';
import { updateFileContentUseCase } from '../update-file-content.use-case';

const file: File = {
  id: 'file-1',
  name: 'note.txt',
  type: 'TEXT',
  folderId: null,
  workspaceId: 'workspace-1',
  createdById: 'user-1',
  content: { text: 'old' },
  sortOrder: 0,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

describe('updateFileContentUseCase', () => {
  it('replaces the content of an owned file', async () => {
    const findById = jest.fn().mockResolvedValue(file);
    const updateContent = jest
      .fn()
      .mockResolvedValue({ ...file, content: { text: 'new' } });

    const result = await updateFileContentUseCase(
      { repository: { findById, updateContent } },
      { workspaceId: 'workspace-1', id: 'file-1', content: { text: 'new' } },
    );

    expect(updateContent).toHaveBeenCalledWith('file-1', { text: 'new' });
    expect(result.content).toEqual({ text: 'new' });
  });

  it('rejects a missing file', async () => {
    const updateContent = jest.fn();

    await expect(
      updateFileContentUseCase(
        {
          repository: {
            findById: jest.fn().mockResolvedValue(null),
            updateContent,
          },
        },
        { workspaceId: 'workspace-1', id: 'gone', content: { text: 'x' } },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(updateContent).not.toHaveBeenCalled();
  });
});
