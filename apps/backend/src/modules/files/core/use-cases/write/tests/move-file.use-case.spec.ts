import { ConflictException, NotFoundException } from '@nestjs/common';
import type { File } from '@prisma/client';

import type { FolderDto } from '@mellon/shared';

import { moveFileUseCase } from '../move-file.use-case';

const file: File = {
  id: 'file-1',
  name: 'note.md',
  type: 'MARKDOWN',
  folderId: 'folder-1',
  workspaceId: 'workspace-1',
  createdById: 'user-1',
  content: { markdown: '' },
  contentVersion: 1,
  searchText: null,
  sortOrder: 0,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

const folderDto: FolderDto = {
  id: 'folder-2',
  name: 'Other',
  parentId: null,
  sortOrder: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('moveFileUseCase', () => {
  it('moves to root without a folder check', async () => {
    const findById = jest.fn().mockResolvedValue(file);
    const updateFolder = jest.fn().mockResolvedValue({ ...file, folderId: null });
    const getFolder = jest.fn();
    const findManyByWorkspace = jest.fn().mockResolvedValue([]);

    await moveFileUseCase(
      { repository: { findById, updateFolder, findManyByWorkspace }, getFolder },
      {
        workspaceId: 'workspace-1',
        id: 'file-1',
        folderId: null,
        actorUserId: 'user-1',
      },
    );

    expect(getFolder).not.toHaveBeenCalled();
    expect(updateFolder).toHaveBeenCalledWith('file-1', null);
  });

  it('verifies the target folder before moving into it', async () => {
    const findById = jest.fn().mockResolvedValue(file);
    const updateFolder = jest.fn().mockResolvedValue({ ...file, folderId: 'folder-2' });
    const getFolder = jest.fn().mockResolvedValue(folderDto);
    const findManyByWorkspace = jest.fn().mockResolvedValue([]);

    await moveFileUseCase(
      { repository: { findById, updateFolder, findManyByWorkspace }, getFolder },
      {
        workspaceId: 'workspace-1',
        id: 'file-1',
        folderId: 'folder-2',
        actorUserId: 'user-1',
      },
    );

    expect(getFolder).toHaveBeenCalledWith('workspace-1', 'folder-2');
    expect(updateFolder).toHaveBeenCalledWith('file-1', 'folder-2');
  });

  it('rejects a missing file', async () => {
    await expect(
      moveFileUseCase(
        {
          repository: {
            findById: jest.fn().mockResolvedValue(null),
            updateFolder: jest.fn(),
            findManyByWorkspace: jest.fn(),
          },
          getFolder: jest.fn(),
        },
        {
          workspaceId: 'workspace-1',
          id: 'gone',
          folderId: null,
          actorUserId: 'user-1',
        },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects a move into a folder that already has a same-named sibling', async () => {
    const findById = jest.fn().mockResolvedValue(file);
    const updateFolder = jest.fn();
    const getFolder = jest.fn().mockResolvedValue(folderDto);
    const findManyByWorkspace = jest
      .fn()
      .mockResolvedValue([{ ...file, id: 'other', name: 'note.md' }]);

    await expect(
      moveFileUseCase(
        { repository: { findById, updateFolder, findManyByWorkspace }, getFolder },
        {
          workspaceId: 'workspace-1',
          id: 'file-1',
          folderId: 'folder-2',
          actorUserId: 'user-1',
        },
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(updateFolder).not.toHaveBeenCalled();
  });
});
