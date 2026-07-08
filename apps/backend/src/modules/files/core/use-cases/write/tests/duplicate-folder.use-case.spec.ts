import type { File } from '@prisma/client';

import type { FolderDto } from '@mellon/shared';

import { duplicateFolderUseCase } from '../duplicate-folder.use-case';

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
        filesRepository: { findManyByWorkspace, findById, create },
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
          filesRepository: { findManyByWorkspace, findById, create },
          cloneSubtreeStructure,
          deleteFolderSubtree,
        },
        { workspaceId: 'workspace-1', rootId: 'root', actorUserId: 'user-1' },
      ),
    ).rejects.toThrow('boom');

    expect(deleteFolderSubtree).toHaveBeenCalledWith('root-copy');
  });
});
