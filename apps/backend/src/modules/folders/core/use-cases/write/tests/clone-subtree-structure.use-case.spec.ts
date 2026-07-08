import { NotFoundException } from '@nestjs/common';
import type { Folder } from '@prisma/client';

import { cloneSubtreeStructureUseCase } from '../clone-subtree-structure.use-case';

const row = (id: string, name: string, parentId: string | null = null): Folder => ({
  id,
  name,
  parentId,
  workspaceId: 'workspace-1',
  createdById: 'user-1',
  sortOrder: 0,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
});

describe('cloneSubtreeStructureUseCase', () => {
  it('names the clone with buildCopyName and clones the whole subtree', async () => {
    const root = row('root', 'Notes');
    const child = row('child', 'Sub', 'root');
    const findById = jest.fn().mockResolvedValue(root);
    const findSubtree = jest.fn().mockResolvedValue([root, child]);
    const findManyByParent = jest.fn().mockResolvedValue([root]);
    const createSubtree = jest.fn().mockResolvedValue({
      root: { ...root, id: 'root-copy', name: 'Notes_copy' },
      idMap: { root: 'root-copy', child: 'child-copy' },
    });

    const result = await cloneSubtreeStructureUseCase(
      { repository: { findById, findSubtree, findManyByParent, createSubtree } },
      { workspaceId: 'workspace-1', rootId: 'root', actorUserId: 'user-1' },
    );

    expect(createSubtree).toHaveBeenCalledWith({
      workspaceId: 'workspace-1',
      createdById: 'user-1',
      rootId: 'root',
      rootParentId: null,
      rootName: 'Notes_copy',
      descendants: [{ id: 'child', name: 'Sub', parentId: 'root' }],
    });
    expect(result.root.name).toBe('Notes_copy');
    expect(result.idMap).toEqual({ root: 'root-copy', child: 'child-copy' });
  });

  it('escalates the copy name when a sibling already used it', async () => {
    const root = row('root', 'Notes');
    const findById = jest.fn().mockResolvedValue(root);
    const findSubtree = jest.fn().mockResolvedValue([root]);
    const findManyByParent = jest.fn().mockResolvedValue([root, row('other', 'Notes_copy')]);
    const createSubtree = jest.fn().mockResolvedValue({
      root: { ...root, id: 'root-copy', name: 'Notes_copy 2' },
      idMap: { root: 'root-copy' },
    });

    await cloneSubtreeStructureUseCase(
      { repository: { findById, findSubtree, findManyByParent, createSubtree } },
      { workspaceId: 'workspace-1', rootId: 'root', actorUserId: 'user-1' },
    );

    expect(createSubtree).toHaveBeenCalledWith(
      expect.objectContaining({ rootName: 'Notes_copy 2' }),
    );
  });

  it('rejects cloning a missing folder', async () => {
    const createSubtree = jest.fn();

    await expect(
      cloneSubtreeStructureUseCase(
        {
          repository: {
            findById: jest.fn().mockResolvedValue(null),
            findSubtree: jest.fn(),
            findManyByParent: jest.fn(),
            createSubtree,
          },
        },
        { workspaceId: 'workspace-1', rootId: 'gone', actorUserId: 'user-1' },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(createSubtree).not.toHaveBeenCalled();
  });
});
