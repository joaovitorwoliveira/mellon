import type { Folder } from '@prisma/client';
import { buildFolderTree } from '../build-folder-tree.helper';

const row = (id: string, parentId: string | null, sortOrder = 0): Folder => ({
  id,
  name: id,
  parentId,
  workspaceId: 'workspace-1',
  createdById: 'user-1',
  sortOrder,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
});

describe('buildFolderTree', () => {
  it('nests descendants under the root', () => {
    const tree = buildFolderTree(
      [row('root', null), row('a', 'root'), row('a1', 'a')],
      'root',
    );

    expect(tree.id).toBe('root');
    expect(tree.children).toHaveLength(1);
    expect(tree.children[0].children[0].id).toBe('a1');
  });

  it('orders siblings by sortOrder then name', () => {
    const tree = buildFolderTree(
      [
        row('root', null),
        row('z', 'root', 1),
        row('b', 'root', 0),
        row('a', 'root', 0),
      ],
      'root',
    );

    expect(tree.children.map((c) => c.id)).toEqual(['a', 'b', 'z']);
  });

  it('throws when the root row is absent', () => {
    expect(() => buildFolderTree([row('a', null)], 'missing')).toThrow(
      /Root folder/,
    );
  });
});
