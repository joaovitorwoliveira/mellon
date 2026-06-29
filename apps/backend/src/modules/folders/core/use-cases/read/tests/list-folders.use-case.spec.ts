import type { Folder } from '@prisma/client';
import { listFoldersUseCase } from '../list-folders.use-case';

const row = (id: string): Folder => ({
  id,
  name: id,
  parentId: null,
  workspaceId: 'workspace-1',
  createdById: 'user-1',
  sortOrder: 0,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
});

describe('listFoldersUseCase', () => {
  it('maps every owned folder to its DTO', async () => {
    const findManyByWorkspace = jest
      .fn()
      .mockResolvedValue([row('a'), row('b')]);

    const result = await listFoldersUseCase(
      { repository: { findManyByWorkspace } },
      'workspace-1',
    );

    expect(findManyByWorkspace).toHaveBeenCalledWith('workspace-1');
    expect(result.map((f) => f.id)).toEqual(['a', 'b']);
  });
});
