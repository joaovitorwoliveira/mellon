import type { File } from '@prisma/client';
import { listFilesUseCase } from '../list-files.use-case';

const row = (id: string): File => ({
  id,
  name: id,
  type: 'TEXT',
  folderId: 'folder-1',
  ownerId: 'owner-1',
  content: { text: '' },
  sortOrder: 0,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
});

describe('listFilesUseCase', () => {
  it('lists owned files, forwarding the folder filter and omitting content', async () => {
    const findManyByOwner = jest.fn().mockResolvedValue([row('a'), row('b')]);

    const result = await listFilesUseCase(
      { repository: { findManyByOwner } },
      { ownerId: 'owner-1', folderId: 'folder-1' },
    );

    expect(findManyByOwner).toHaveBeenCalledWith('owner-1', 'folder-1');
    expect(result.map((f) => f.id)).toEqual(['a', 'b']);
    expect(result[0]).not.toHaveProperty('content');
  });
});
