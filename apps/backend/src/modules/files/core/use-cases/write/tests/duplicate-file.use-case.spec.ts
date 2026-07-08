import { NotFoundException } from '@nestjs/common';
import type { File } from '@prisma/client';

import { duplicateFileUseCase } from '../duplicate-file.use-case';

const source: File = {
  id: 'file-1',
  name: 'report.md',
  type: 'MARKDOWN',
  folderId: 'folder-1',
  workspaceId: 'workspace-1',
  createdById: 'user-1',
  content: { markdown: 'hello' },
  contentVersion: 1,
  searchText: 'hello',
  sortOrder: 0,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

describe('duplicateFileUseCase', () => {
  it('duplicates content and type with a _copy suffix beside the original', async () => {
    const findById = jest.fn().mockResolvedValue(source);
    const findManyByWorkspace = jest.fn().mockResolvedValue([source]);
    const create = jest.fn().mockResolvedValue({ ...source, id: 'file-2', name: 'report_copy.md' });
    const emitEvent = jest.fn();

    const result = await duplicateFileUseCase(
      { repository: { findById, findManyByWorkspace, create }, emitEvent },
      { workspaceId: 'workspace-1', id: 'file-1', actorUserId: 'user-2' },
    );

    expect(findManyByWorkspace).toHaveBeenCalledWith('workspace-1', 'folder-1');
    expect(create).toHaveBeenCalledWith({
      workspaceId: 'workspace-1',
      createdById: 'user-2',
      name: 'report_copy.md',
      type: 'MARKDOWN',
      folderId: 'folder-1',
      content: { markdown: 'hello' },
      searchText: 'hello',
    });
    expect(result.id).toBe('file-2');
    expect(emitEvent).toHaveBeenCalledWith({
      type: 'file.created',
      workspaceId: 'workspace-1',
      fileId: 'file-2',
      actorUserId: 'user-2',
    });
  });

  it('escalates to a numbered suffix when a copy already exists', async () => {
    const findById = jest.fn().mockResolvedValue(source);
    const findManyByWorkspace = jest
      .fn()
      .mockResolvedValue([source, { ...source, id: 'file-2', name: 'report_copy.md' }]);
    const create = jest
      .fn()
      .mockResolvedValue({ ...source, id: 'file-3', name: 'report_copy 2.md' });

    await duplicateFileUseCase(
      { repository: { findById, findManyByWorkspace, create } },
      { workspaceId: 'workspace-1', id: 'file-1', actorUserId: 'user-1' },
    );

    expect(create).toHaveBeenCalledWith(expect.objectContaining({ name: 'report_copy 2.md' }));
  });

  it('rejects duplicating a missing file', async () => {
    const create = jest.fn();

    await expect(
      duplicateFileUseCase(
        {
          repository: {
            findById: jest.fn().mockResolvedValue(null),
            findManyByWorkspace: jest.fn(),
            create,
          },
        },
        { workspaceId: 'workspace-1', id: 'gone', actorUserId: 'user-1' },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(create).not.toHaveBeenCalled();
  });
});
