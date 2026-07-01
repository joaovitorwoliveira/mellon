import type { Folder } from '@prisma/client';

import { toFolderDto } from '../to-folder-dto.helper';

describe('toFolderDto', () => {
  it('maps a row to the wire shape with ISO dates', () => {
    const folder: Folder = {
      id: 'folder-1',
      name: 'Docs',
      parentId: 'parent-1',
      workspaceId: 'workspace-1',
      createdById: 'user-1',
      sortOrder: 2,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-02T00:00:00.000Z'),
    };

    expect(toFolderDto(folder)).toEqual({
      id: 'folder-1',
      name: 'Docs',
      parentId: 'parent-1',
      sortOrder: 2,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    });
  });
});
