import type { PrismaService } from '../../../prisma/prisma.service';
import { FoldersRepository } from '../folders.repository';

type FolderDelegate = {
  findFirst: jest.Mock;
  findMany: jest.Mock;
  create: jest.Mock;
  update: jest.Mock;
  delete: jest.Mock;
};

function makeRepo(folder: Partial<FolderDelegate>, queryRaw = jest.fn()) {
  return new FoldersRepository({
    folder,
    $queryRaw: queryRaw,
  } as unknown as PrismaService);
}

describe('FoldersRepository', () => {
  it('findById scopes the query to id and workspace', async () => {
    const findFirst = jest.fn().mockResolvedValue(null);
    const repo = makeRepo({ findFirst });

    await repo.findById('workspace-1', 'folder-1');

    expect(findFirst).toHaveBeenCalledWith({
      where: { id: 'folder-1', workspaceId: 'workspace-1' },
    });
  });

  it('create stores workspace, createdBy, name and parent', async () => {
    const create = jest.fn().mockResolvedValue({});
    const repo = makeRepo({ create });

    await repo.create({
      workspaceId: 'workspace-1',
      createdById: 'user-1',
      name: 'Docs',
      parentId: null,
    });

    expect(create).toHaveBeenCalledWith({
      data: {
        workspaceId: 'workspace-1',
        createdById: 'user-1',
        name: 'Docs',
        parentId: null,
      },
    });
  });

  it('findSubtree runs a raw recursive query', async () => {
    const queryRaw = jest.fn().mockResolvedValue([]);
    const repo = makeRepo({}, queryRaw);

    await repo.findSubtree('workspace-1', 'root');

    expect(queryRaw).toHaveBeenCalledTimes(1);
  });
});
