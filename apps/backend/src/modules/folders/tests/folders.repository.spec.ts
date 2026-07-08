import type { PrismaService } from '../../../prisma/prisma.service';
import { FoldersRepository } from '../folders.repository';

type FolderDelegate = {
  findFirst: jest.Mock;
  findMany: jest.Mock;
  create: jest.Mock;
  update: jest.Mock;
  delete: jest.Mock;
};

function makeRepo(folder: Partial<FolderDelegate>, queryRaw = jest.fn(), transaction = jest.fn()) {
  return new FoldersRepository({
    folder,
    $queryRaw: queryRaw,
    $transaction: transaction,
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

  it('findManyByParent scopes the query to workspace and parent', async () => {
    const findMany = jest.fn().mockResolvedValue([]);
    const repo = makeRepo({ findMany });

    await repo.findManyByParent('workspace-1', null);

    expect(findMany).toHaveBeenCalledWith({
      where: { workspaceId: 'workspace-1', parentId: null },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  });

  it('createSubtree clones the root and descendants inside a transaction, parents before children', async () => {
    let counter = 0;
    const tx = {
      folder: {
        create: jest.fn().mockImplementation(({ data }: { data: Record<string, unknown> }) => {
          counter += 1;
          return Promise.resolve({ id: `new-${counter}`, ...data });
        }),
      },
    };
    const transaction = jest.fn().mockImplementation((fn: (tx: unknown) => unknown) => fn(tx));
    const repo = makeRepo({}, jest.fn(), transaction);

    const result = await repo.createSubtree({
      workspaceId: 'workspace-1',
      createdById: 'user-1',
      rootId: 'root',
      rootParentId: null,
      rootName: 'Docs_copy',
      descendants: [
        { id: 'grandchild', name: 'Grandchild', parentId: 'child' },
        { id: 'child', name: 'Child', parentId: 'root' },
      ],
    });

    expect(result.root.name).toBe('Docs_copy');
    expect(result.idMap).toEqual({
      root: 'new-1',
      child: 'new-2',
      grandchild: 'new-3',
    });
    expect(tx.folder.create).toHaveBeenCalledTimes(3);
  });
});
