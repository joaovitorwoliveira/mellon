import { NotFoundException } from '@nestjs/common';
import type { Folder } from '@prisma/client';
import { getFolderTreeUseCase } from '../get-folder-tree.use-case';

const row = (id: string, parentId: string | null, sortOrder = 0): Folder => ({
  id,
  name: id,
  parentId,
  ownerId: 'owner-1',
  sortOrder,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
});

describe('getFolderTreeUseCase', () => {
  it('nests the subtree rows under the root', async () => {
    const root = row('root', null);
    const findById = jest.fn().mockResolvedValue(root);
    const findSubtree = jest
      .fn()
      .mockResolvedValue([
        root,
        row('child', 'root'),
        row('grandchild', 'child'),
      ]);

    const tree = await getFolderTreeUseCase(
      { repository: { findById, findSubtree } },
      { ownerId: 'owner-1', rootId: 'root' },
    );

    expect(findSubtree).toHaveBeenCalledWith('owner-1', 'root');
    expect(tree.id).toBe('root');
    expect(tree.children).toHaveLength(1);
    expect(tree.children[0].id).toBe('child');
    expect(tree.children[0].children[0].id).toBe('grandchild');
  });

  it('rejects when the root folder is missing or non-owned', async () => {
    await expect(
      getFolderTreeUseCase(
        {
          repository: {
            findById: jest.fn().mockResolvedValue(null),
            findSubtree: jest.fn(),
          },
        },
        { ownerId: 'owner-1', rootId: 'gone' },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
