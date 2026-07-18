import { NotFoundException } from '@nestjs/common';
import type { File } from '@prisma/client';

import { getFileBacklinksUseCase } from '../get-file-backlinks.use-case';

const target: File = {
  id: 'target-1',
  name: 'target.md',
  type: 'MARKDOWN',
  folderId: null,
  workspaceId: 'workspace-1',
  createdById: 'user-1',
  content: { markdown: '' },
  contentVersion: 1,
  searchText: '',
  sortOrder: 0,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

const source = {
  id: 'source-1',
  name: 'source.md',
  type: 'MARKDOWN' as const,
  folderId: 'folder-1',
  workspaceId: 'workspace-1',
  createdById: 'user-1',
  contentVersion: 1,
  searchText: 'linked',
  sortOrder: 0,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

describe('getFileBacklinksUseCase', () => {
  it('returns referencing files in the workspace', async () => {
    const findById = jest.fn().mockResolvedValue(target);
    const findBacklinkSources = jest.fn().mockResolvedValue([source]);

    const result = await getFileBacklinksUseCase(
      { repository: { findById, findBacklinkSources } },
      { workspaceId: 'workspace-1', id: 'target-1' },
    );

    expect(findBacklinkSources).toHaveBeenCalledWith('workspace-1', 'target-1');
    expect(result).toEqual([
      {
        id: 'source-1',
        name: 'source.md',
        type: 'MARKDOWN',
        folderId: 'folder-1',
      },
    ]);
  });

  it('returns an empty array when nothing references the file', async () => {
    const result = await getFileBacklinksUseCase(
      {
        repository: {
          findById: jest.fn().mockResolvedValue(target),
          findBacklinkSources: jest.fn().mockResolvedValue([]),
        },
      },
      { workspaceId: 'workspace-1', id: 'target-1' },
    );

    expect(result).toEqual([]);
  });

  it('rejects a file outside the workspace like a missing file', async () => {
    await expect(
      getFileBacklinksUseCase(
        {
          repository: {
            findById: jest.fn().mockResolvedValue(null),
            findBacklinkSources: jest.fn(),
          },
        },
        { workspaceId: 'workspace-1', id: 'foreign-target' },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
