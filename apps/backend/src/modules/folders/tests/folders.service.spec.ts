import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { Folder } from '@prisma/client';

import { RealtimeService } from '../../realtime/realtime.service';
import { FoldersRepository } from '../folders.repository';
import { FoldersService } from '../folders.service';

const row = (id: string, parentId: string | null = null): Folder => ({
  id,
  name: id,
  parentId,
  workspaceId: 'workspace-1',
  createdById: 'user-1',
  sortOrder: 0,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
});

function makeService(repo: Partial<FoldersRepository>) {
  return new FoldersService(
    repo as FoldersRepository,
    { emitToWorkspace: jest.fn() } as unknown as RealtimeService,
  );
}

describe('FoldersService', () => {
  it('create delegates to the create use-case', async () => {
    const service = makeService({
      create: jest.fn().mockResolvedValue(row('folder-1')),
      findManyByParent: jest.fn().mockResolvedValue([]),
    });

    const result = await service.create('workspace-1', 'user-1', {
      name: 'Docs',
    });

    expect(result.id).toBe('folder-1');
  });

  it('getFolder surfaces a not-found from the use-case', async () => {
    const service = makeService({
      findById: jest.fn().mockResolvedValue(null),
    });

    await expect(service.getFolder('workspace-1', 'gone')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('move surfaces a cycle rejection from the use-case', async () => {
    const service = makeService({
      findById: jest
        .fn()
        .mockResolvedValueOnce(row('a'))
        .mockResolvedValueOnce(row('a-child', 'a')),
      findSubtree: jest.fn().mockResolvedValue([row('a'), row('a-child', 'a')]),
      findManyByParent: jest.fn().mockResolvedValue([]),
      updateParent: jest.fn(),
    });

    await expect(
      service.move('workspace-1', 'a', 'user-1', { parentId: 'a-child' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('cloneSubtreeStructure delegates to the clone use-case', async () => {
    const service = makeService({
      findById: jest.fn().mockResolvedValue(row('root')),
      findSubtree: jest.fn().mockResolvedValue([row('root')]),
      findManyByParent: jest.fn().mockResolvedValue([]),
      createSubtree: jest.fn().mockResolvedValue({
        root: { ...row('root'), id: 'root-copy', name: 'root_copy' },
        idMap: { root: 'root-copy' },
      }),
    });

    const result = await service.cloneSubtreeStructure('workspace-1', 'root', 'user-1');

    expect(result.root.id).toBe('root-copy');
    expect(result.idMap).toEqual({ root: 'root-copy' });
  });

  it('deleteSubtree delegates to the repository', async () => {
    const del = jest.fn().mockResolvedValue(undefined);
    const service = makeService({ delete: del });

    await service.deleteSubtree('root-copy');

    expect(del).toHaveBeenCalledWith('root-copy');
  });
});
