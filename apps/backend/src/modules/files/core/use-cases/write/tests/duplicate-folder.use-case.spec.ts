import type { File } from '@prisma/client';

import { MELLON_FILE_LINK_SCHEME, type FolderDto } from '@mellon/shared';

import { duplicateFolderUseCase } from '../duplicate-folder.use-case';

const findOwnerPlan = jest.fn().mockResolvedValue('FREE');
const countInWorkspace = jest.fn().mockResolvedValue(0);
const countInFolderSubtree = jest.fn().mockResolvedValue(2);
const findManyIdsInWorkspace = jest.fn().mockResolvedValue([]);
const replaceSourceFileLinks = jest.fn().mockResolvedValue(undefined);
const updateContent = jest.fn().mockImplementation((id: string, content: File['content']) =>
  Promise.resolve({
    id,
    content,
    contentVersion: 2,
  }),
);

const rootDto: FolderDto = {
  id: 'root-copy',
  name: 'Notes_copy',
  parentId: null,
  sortOrder: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const fileRow = (
  id: string,
  name: string,
  folderId: string,
  content: File['content'] = { markdown: 'hi' },
): File => ({
  id,
  name,
  type: 'MARKDOWN',
  folderId,
  workspaceId: 'workspace-1',
  createdById: 'user-1',
  content,
  contentVersion: 1,
  searchText: 'hi',
  sortOrder: 0,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
});

const repository = (overrides: Record<string, jest.Mock> = {}) => ({
  findManyByWorkspace: overrides.findManyByWorkspace ?? jest.fn(),
  findById: overrides.findById ?? jest.fn(),
  create: overrides.create ?? jest.fn(),
  countInWorkspace,
  countInFolderSubtree,
  findManyIdsInWorkspace,
  replaceSourceFileLinks,
  updateContent,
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
    const create = jest
      .fn()
      .mockImplementationOnce(() => Promise.resolve(fileRow('file-1-copy', 'a.md', 'root-copy')))
      .mockImplementationOnce(() => Promise.resolve(fileRow('file-2-copy', 'b.md', 'child-copy')));
    const deleteFolderSubtree = jest.fn();
    const emitEvent = jest.fn();

    const result = await duplicateFolderUseCase(
      {
        filesRepository: repository({ findManyByWorkspace, findById, create }),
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
          filesRepository: repository({ findManyByWorkspace, findById, create }),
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
          filesRepository: repository(),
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

  it('rewrites in-subtree links after all files are created and leaves outside links unchanged', async () => {
    const file1Id = '11111111-1111-4111-8111-111111111111';
    const file2Id = '22222222-2222-4222-8222-222222222222';
    const file1CopyId = '33333333-3333-4333-8333-333333333333';
    const file2CopyId = '44444444-4444-4444-8444-444444444444';
    const externalId = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
    const targetContent = { markdown: 'target' };
    const sourceContent = {
      markdown: `[Inside](${MELLON_FILE_LINK_SCHEME}${file2Id}) [Outside](${MELLON_FILE_LINK_SCHEME}${externalId})`,
    };
    const cloneSubtreeStructure = jest.fn().mockResolvedValue({
      root: rootDto,
      idMap: { root: 'root-copy' },
    });
    const file1 = fileRow(file1Id, 'a.md', 'root', sourceContent);
    const file2 = fileRow(file2Id, 'b.md', 'root', targetContent);
    const findManyByWorkspace = jest.fn().mockResolvedValue([file1, file2]);
    const findById = jest
      .fn()
      .mockImplementation((_ws: string, id: string) =>
        Promise.resolve(id === file1Id ? file1 : file2),
      );
    const create = jest
      .fn()
      .mockImplementationOnce(() =>
        Promise.resolve(fileRow(file1CopyId, 'a.md', 'root-copy', sourceContent)),
      )
      .mockImplementationOnce(() =>
        Promise.resolve(fileRow(file2CopyId, 'b.md', 'root-copy', targetContent)),
      );
    findManyIdsInWorkspace.mockResolvedValue([file2CopyId, externalId]);

    await duplicateFolderUseCase(
      {
        filesRepository: repository({ findManyByWorkspace, findById, create }),
        findOwnerPlan,
        cloneSubtreeStructure,
        deleteFolderSubtree: jest.fn(),
      },
      { workspaceId: 'workspace-1', rootId: 'root', actorUserId: 'user-1' },
    );

    expect(updateContent).toHaveBeenCalledWith(
      file1CopyId,
      {
        markdown: `[Inside](${MELLON_FILE_LINK_SCHEME}${file2CopyId}) [Outside](${MELLON_FILE_LINK_SCHEME}${externalId})`,
      },
      1,
      expect.any(String),
    );
    expect(replaceSourceFileLinks).toHaveBeenCalled();
  });
});
