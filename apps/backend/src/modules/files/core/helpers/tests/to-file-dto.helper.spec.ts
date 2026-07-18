import type { File } from '@prisma/client';

import { toFileDto, toFileWithContentDto } from '../to-file-dto.helper';

const file: File = {
  id: 'file-1',
  name: 'note.md',
  type: 'MARKDOWN',
  folderId: 'folder-1',
  workspaceId: 'workspace-1',
  createdById: 'user-1',
  content: { text: 'hello' },
  contentVersion: 1,
  searchText: 'hello',
  sortOrder: 3,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-02T00:00:00.000Z'),
};

describe('toFileDto', () => {
  it('omits content and serialises dates', () => {
    const dto = toFileDto(file);

    expect(dto).toEqual({
      id: 'file-1',
      name: 'note.md',
      type: 'MARKDOWN',
      folderId: 'folder-1',
      sortOrder: 3,
      contentVersion: 1,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    });
    expect(dto).not.toHaveProperty('content');
  });
});

describe('toFileWithContentDto', () => {
  it('includes the JSONB content', () => {
    expect(toFileWithContentDto(file).content).toEqual({ text: 'hello' });
  });
});
