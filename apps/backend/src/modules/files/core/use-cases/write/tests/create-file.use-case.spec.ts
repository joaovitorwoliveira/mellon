import { ConflictException, NotFoundException } from '@nestjs/common';
import type { File } from '@prisma/client';

import type { FolderDto } from '@mellon/shared';

import { createFileUseCase } from '../create-file.use-case';

const findOwnerPlan = jest.fn().mockResolvedValue('FREE');
const countInWorkspace = jest.fn().mockResolvedValue(0);

const created: File = {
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

const folderDto: FolderDto = {
  id: 'folder-1',
  name: 'Docs',
  parentId: null,
  sortOrder: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('createFileUseCase', () => {
  it('defaults content for the type at root and skips the folder check', async () => {
    const create = jest.fn().mockResolvedValue(created);
    const getFolder = jest.fn();
    const findManyByWorkspace = jest.fn().mockResolvedValue([]);

    await createFileUseCase(
      {
        repository: {
          create,
          findManyByWorkspace,
          countInWorkspace,
          findManyIdsInWorkspace: jest.fn().mockResolvedValue([]),
          replaceSourceFileLinks: jest.fn(),
        },
        getFolder,
        findOwnerPlan,
      },
      {
        workspaceId: 'workspace-1',
        createdById: 'user-1',
        name: 'note.md',
        type: 'MARKDOWN',
      },
    );

    expect(getFolder).not.toHaveBeenCalled();
    expect(create).toHaveBeenCalledWith({
      workspaceId: 'workspace-1',
      createdById: 'user-1',
      name: 'note.md',
      type: 'MARKDOWN',
      folderId: null,
      content: { markdown: '' },
      searchText: '',
    });
  });

  it('verifies the target folder when folderId is given', async () => {
    const create = jest.fn().mockResolvedValue({ ...created, folderId: 'folder-1' });
    const getFolder = jest.fn().mockResolvedValue(folderDto);
    const findManyByWorkspace = jest.fn().mockResolvedValue([]);

    await createFileUseCase(
      {
        repository: {
          create,
          findManyByWorkspace,
          countInWorkspace,
          findManyIdsInWorkspace: jest.fn().mockResolvedValue([]),
          replaceSourceFileLinks: jest.fn(),
        },
        getFolder,
        findOwnerPlan,
      },
      {
        workspaceId: 'workspace-1',
        createdById: 'user-1',
        name: 'note.md',
        type: 'MARKDOWN',
        folderId: 'folder-1',
      },
    );

    expect(getFolder).toHaveBeenCalledWith('workspace-1', 'folder-1');
    expect(findManyByWorkspace).toHaveBeenCalledWith('workspace-1', 'folder-1');
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        folderId: 'folder-1',
        content: { markdown: '' },
        searchText: '',
      }),
    );
  });

  it('honours explicit content over the default', async () => {
    const create = jest.fn().mockResolvedValue(created);
    const findManyByWorkspace = jest.fn().mockResolvedValue([]);

    await createFileUseCase(
      {
        repository: {
          create,
          findManyByWorkspace,
          countInWorkspace,
          findManyIdsInWorkspace: jest.fn().mockResolvedValue([]),
          replaceSourceFileLinks: jest.fn(),
        },
        getFolder: jest.fn(),
        findOwnerPlan,
      },
      {
        workspaceId: 'workspace-1',
        createdById: 'user-1',
        name: 'note.md',
        type: 'MARKDOWN',
        content: { markdown: 'seeded' },
      },
    );

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ content: { markdown: 'seeded' }, searchText: 'seeded' }),
    );
  });

  it('propagates a not-found when the folder check fails', async () => {
    const create = jest.fn();
    const getFolder = jest.fn().mockRejectedValue(new NotFoundException('Folder not found'));
    const findManyByWorkspace = jest.fn().mockResolvedValue([]);

    await expect(
      createFileUseCase(
        {
          repository: {
            create,
            findManyByWorkspace,
            countInWorkspace,
            findManyIdsInWorkspace: jest.fn().mockResolvedValue([]),
            replaceSourceFileLinks: jest.fn(),
          },
          getFolder,
          findOwnerPlan,
        },
        {
          workspaceId: 'workspace-1',
          createdById: 'user-1',
          name: 'x',
          type: 'MARKDOWN',
          folderId: 'gone',
        },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(create).not.toHaveBeenCalled();
  });

  it('rejects a name that collides with a sibling', async () => {
    const create = jest.fn();
    const getFolder = jest.fn();
    const findManyByWorkspace = jest.fn().mockResolvedValue([{ ...created, name: 'note.md' }]);

    await expect(
      createFileUseCase(
        {
          repository: {
            create,
            findManyByWorkspace,
            countInWorkspace,
            findManyIdsInWorkspace: jest.fn().mockResolvedValue([]),
            replaceSourceFileLinks: jest.fn(),
          },
          getFolder,
          findOwnerPlan,
        },
        {
          workspaceId: 'workspace-1',
          createdById: 'user-1',
          name: 'note.md',
          type: 'MARKDOWN',
        },
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(create).not.toHaveBeenCalled();
  });

  it('rejects when the workspace is at the file cap', async () => {
    countInWorkspace.mockResolvedValueOnce(500);

    await expect(
      createFileUseCase(
        {
          repository: {
            create: jest.fn(),
            findManyByWorkspace: jest.fn(),
            countInWorkspace,
            findManyIdsInWorkspace: jest.fn().mockResolvedValue([]),
            replaceSourceFileLinks: jest.fn(),
          },
          getFolder: jest.fn(),
          findOwnerPlan,
        },
        {
          workspaceId: 'workspace-1',
          createdById: 'user-1',
          name: 'note.md',
          type: 'MARKDOWN',
        },
      ),
    ).rejects.toMatchObject({
      response: { code: 'PLAN_LIMIT_REACHED', entitlement: 'maxFilesPerWorkspace' },
    });
  });
});
