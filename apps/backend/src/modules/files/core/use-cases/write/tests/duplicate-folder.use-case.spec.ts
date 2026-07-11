import type { File } from '@prisma/client';

import type { FolderDto } from '@mellon/shared';

import { duplicateFolderUseCase } from '../duplicate-folder.use-case';

const findOwnerPlan = jest.fn().mockResolvedValue('FREE');
const countInWorkspace = jest.fn().mockResolvedValue(0);
const countInFolderSubtree = jest.fn().mockResolvedValue(2);

const rootDto: FolderDto = {
  id: 'root-copy',
  name: 'Notes_copy',
  parentId: null,
  sortOrder: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const fileRow = (id: string, name: string, folderId: string): File => ({
  id,
  name,
  type: 'MARKDOWN',
  folderId,
  workspaceId: 'workspace-1',
  createdById: 'user-1',
  content: { markdown: 'hi' },
  contentVersion: 1,
  searchText: 'hi',
  sortOrder: 0,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
});

describe('duplicateFolderUseCase', () => {
  it('clones the folder structure then clones every file into its mapped new folder', async () => {
    const cloneSubtreeStructure = jest.fn().mockResolvedValue({
      root: rootDto,
      idMap: { root: 'root-copy', child: 'child-copy' },
    });
    const file1 = fileRow('file-1', 'a.md', 'root');
    const file2 = fileRow('file-2', 'b.md', 'child');
    const findManyByWorkspace = jest
      .fn()
      .mockImplementation((_ws: string, folderId: string) =>
        Promise.resolve(folderId === 'root' ? [file1] : [file2]),
      );
    const findById = jest
      .fn()
      .mockImplementation((_ws: string, id: string) =>
        Promise.resolve(id === 'file-1' ? file1 : file2),
      );
    const create = jest.fn().mockResolvedValue(fileRow('file-3', 'a.md', 'root-copy'));
    const deleteFolderSubtree = jest.fn();
    const emitEvent = jest.fn();

    const result = await duplicateFolderUseCase(
      {
        filesRepository: {
          findManyByWorkspace,
          findById,
          create,
          countInWorkspace,
          countInFolderSubtree,
        },
        findOwnerPlan,
        cloneSubtreeStructure,
        deleteFolderSubtree,
        emitEvent,
      },
      { workspaceId: 'workspace-1', rootId: 'root', actorUserId: 'user-1' },
    );

    expect(cloneSubtreeStructure).toHaveBeenCalledWith('workspace-1', 'root', 'user-1');
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'a.md', folderId: 'root-copy' }),
    );
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'b.md', folderId: 'child-copy' }),
    );
    expect(deleteFolderSubtree).not.toHaveBeenCalled();
    expect(emitEvent).toHaveBeenCalledWith({
      type: 'folder.created',
      workspaceId: 'workspace-1',
      folderId: 'root-copy',
      actorUserId: 'user-1',
    });
    expect(result).toBe(rootDto);
  });

  it('deletes the newly cloned root and rethrows when file cloning fails', async () => {
    const cloneSubtreeStructure = jest.fn().mockResolvedValue({
      root: rootDto,
      idMap: { root: 'root-copy' },
    });
    const findManyByWorkspace = jest.fn().mockResolvedValue([fileRow('file-1', 'a.md', 'root')]);
    const findById = jest.fn().mockRejectedValue(new Error('boom'));
    const create = jest.fn();
    const deleteFolderSubtree = jest.fn();

    await expect(
      duplicateFolderUseCase(
        {
          filesRepository: {
            findManyByWorkspace,
            findById,
            create,
            countInWorkspace,
            countInFolderSubtree,
          },
          findOwnerPlan,
          cloneSubtreeStructure,
          deleteFolderSubtree,
        },
        { workspaceId: 'workspace-1', rootId: 'root', actorUserId: 'user-1' },
      ),
    ).rejects.toThrow('boom');

    expect(deleteFolderSubtree).toHaveBeenCalledWith('root-copy');
  });

  it('rejects when duplicating the folder would exceed the file cap', async () => {
    countInWorkspace.mockResolvedValueOnce(499);
    countInFolderSubtree.mockResolvedValueOnce(2);

    await expect(
      duplicateFolderUseCase(
        {
          filesRepository: {
            findManyByWorkspace: jest.fn(),
            findById: jest.fn(),
            create: jest.fn(),
            countInWorkspace,
            countInFolderSubtree,
          },
          findOwnerPlan,
          cloneSubtreeStructure: jest.fn(),
          deleteFolderSubtree: jest.fn(),
        },
        { workspaceId: 'workspace-1', rootId: 'root', actorUserId: 'user-1' },
      ),
    ).rejects.toMatchObject({
      response: { code: 'PLAN_LIMIT_REACHED', entitlement: 'maxFilesPerWorkspace' },
    });
  });
});
