import { ConflictException, NotFoundException } from '@nestjs/common';
import type { File } from '@prisma/client';

import { updateFileUseCase } from '../update-file.use-case';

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

describe('updateFileUseCase', () => {
  it('updates name and sortOrder of an owned file', async () => {
    const findById = jest.fn().mockResolvedValue(file);
    const update = jest.fn().mockResolvedValue({ ...file, name: 'renamed.md', sortOrder: 2 });
    const findManyByWorkspace = jest.fn().mockResolvedValue([]);

    const result = await updateFileUseCase(
      { repository: { findById, update, findManyByWorkspace } },
      {
        workspaceId: 'workspace-1',
        id: 'file-1',
        name: 'renamed.md',
        sortOrder: 2,
        actorUserId: 'user-1',
      },
    );

    expect(update).toHaveBeenCalledWith('file-1', {
      name: 'renamed.md',
      sortOrder: 2,
      type: 'MARKDOWN',
    });
    expect(result.name).toBe('renamed.md');
  });

  it('updates type and recomputes searchText when the extension changes', async () => {
    const findById = jest.fn().mockResolvedValue(file);
    const update = jest.fn().mockResolvedValue({ ...file, name: 'note.canvas', type: 'CANVAS' });
    const findManyByWorkspace = jest.fn().mockResolvedValue([]);

    await updateFileUseCase(
      { repository: { findById, update, findManyByWorkspace } },
      {
        workspaceId: 'workspace-1',
        id: 'file-1',
        name: 'note.canvas',
        actorUserId: 'user-1',
      },
    );

    expect(update).toHaveBeenCalledWith('file-1', {
      name: 'note.canvas',
      type: 'CANVAS',
      searchText: '',
    });
  });

  it('rejects an invalid file name', async () => {
    await expect(
      updateFileUseCase(
        {
          repository: {
            findById: jest.fn().mockResolvedValue(file),
            update: jest.fn(),
            findManyByWorkspace: jest.fn().mockResolvedValue([]),
          },
        },
        {
          workspaceId: 'workspace-1',
          id: 'file-1',
          name: 'invalid.doc',
          actorUserId: 'user-1',
        },
      ),
    ).rejects.toThrow('File names must end with .md, .canvas, or .note');
  });

  it('rejects a missing file', async () => {
    const update = jest.fn();

    await expect(
      updateFileUseCase(
        {
          repository: {
            findById: jest.fn().mockResolvedValue(null),
            update,
            findManyByWorkspace: jest.fn(),
          },
        },
        {
          workspaceId: 'workspace-1',
          id: 'gone',
          name: 'note.md',
          actorUserId: 'user-1',
        },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(update).not.toHaveBeenCalled();
  });

  it('rejects a name that collides with a sibling other than itself', async () => {
    const update = jest.fn();
    const findManyByWorkspace = jest.fn().mockResolvedValue([
      { ...file, id: 'file-1', name: 'note.md' },
      { ...file, id: 'file-2', name: 'renamed.md' },
    ]);

    await expect(
      updateFileUseCase(
        {
          repository: { findById: jest.fn().mockResolvedValue(file), update, findManyByWorkspace },
        },
        {
          workspaceId: 'workspace-1',
          id: 'file-1',
          name: 'renamed.md',
          actorUserId: 'user-1',
        },
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(update).not.toHaveBeenCalled();
  });
});
