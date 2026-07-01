import { NotFoundException } from '@nestjs/common';
import type { FolderDto } from '@mellon/shared';
import type { File } from '@prisma/client';
import { moveFileUseCase } from '../move-file.use-case';

const file: File = {
  id: 'file-1',
  name: 'note.txt',
  type: 'TEXT',
  folderId: 'folder-1',
  workspaceId: 'workspace-1',
  createdById: 'user-1',
  content: { text: '' },
  contentVersion: 1,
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
    const updateFolder = jest
      .fn()
      .mockResolvedValue({ ...file, folderId: null });
    const getFolder = jest.fn();

    await moveFileUseCase(
      { repository: { findById, updateFolder }, getFolder },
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
    const updateFolder = jest
      .fn()
      .mockResolvedValue({ ...file, folderId: 'folder-2' });
    const getFolder = jest.fn().mockResolvedValue(folderDto);

    await moveFileUseCase(
      { repository: { findById, updateFolder }, getFolder },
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
});
