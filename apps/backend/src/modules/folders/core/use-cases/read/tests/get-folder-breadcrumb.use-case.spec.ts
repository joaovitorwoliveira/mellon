import { NotFoundException } from '@nestjs/common';
import type { Folder } from '@prisma/client';
import { getFolderBreadcrumbUseCase } from '../get-folder-breadcrumb.use-case';

const row = (id: string, parentId: string | null): Folder => ({
  id,
  name: id,
  parentId,
  workspaceId: 'workspace-1',
  createdById: 'user-1',
  sortOrder: 0,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
});

describe('getFolderBreadcrumbUseCase', () => {
  it('returns the ancestor chain as DTOs in the repository order', async () => {
    const findById = jest.fn().mockResolvedValue(row('leaf', 'mid'));
    const findBreadcrumb = jest
      .fn()
      .mockResolvedValue([
        row('root', null),
        row('mid', 'root'),
        row('leaf', 'mid'),
      ]);

    const chain = await getFolderBreadcrumbUseCase(
      { repository: { findById, findBreadcrumb } },
      { workspaceId: 'workspace-1', id: 'leaf' },
    );

    expect(findBreadcrumb).toHaveBeenCalledWith('workspace-1', 'leaf');
    expect(chain.map((f) => f.id)).toEqual(['root', 'mid', 'leaf']);
  });

  it('rejects a missing folder', async () => {
    await expect(
      getFolderBreadcrumbUseCase(
        {
          repository: {
            findById: jest.fn().mockResolvedValue(null),
            findBreadcrumb: jest.fn(),
          },
        },
        { workspaceId: 'workspace-1', id: 'gone' },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
