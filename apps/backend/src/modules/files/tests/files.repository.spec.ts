import type { PrismaService } from '../../../prisma/prisma.service';
import { FilesRepository } from '../files.repository';

type FileDelegate = {
  findFirst: jest.Mock;
  findMany: jest.Mock;
  create: jest.Mock;
  update: jest.Mock;
  delete: jest.Mock;
};

function makeRepo(file: Partial<FileDelegate>, queryRaw: jest.Mock = jest.fn()) {
  return new FilesRepository({
    file,
    $queryRaw: queryRaw,
  } as unknown as PrismaService);
}

describe('FilesRepository', () => {
  it('findById scopes the query to id and workspace', async () => {
    const findFirst = jest.fn().mockResolvedValue(null);
    const repo = makeRepo({ findFirst });

    await repo.findById('workspace-1', 'file-1');

    expect(findFirst).toHaveBeenCalledWith({
      where: { id: 'file-1', workspaceId: 'workspace-1' },
    });
  });

  it('findManyByWorkspace omits the folder filter when none is given', async () => {
    const findMany = jest.fn().mockResolvedValue([]);
    const repo = makeRepo({ findMany });

    await repo.findManyByWorkspace('workspace-1');

    expect(findMany).toHaveBeenCalledWith({
      where: { workspaceId: 'workspace-1' },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      omit: { content: true },
    });
  });

  it('findManyByWorkspace applies the folder filter when given', async () => {
    const findMany = jest.fn().mockResolvedValue([]);
    const repo = makeRepo({ findMany });

    await repo.findManyByWorkspace('workspace-1', 'folder-1');

    expect(findMany).toHaveBeenCalledWith({
      where: { workspaceId: 'workspace-1', folderId: 'folder-1' },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      omit: { content: true },
    });
  });

  it('updateContent returns the updated row when the version matches', async () => {
    const updatedRow = {
      id: 'file-1',
      content: { text: 'x' },
      contentVersion: 2,
    };
    const queryRaw = jest.fn().mockResolvedValue([updatedRow]);
    const repo = makeRepo({}, queryRaw);

    const result = await repo.updateContent('file-1', { text: 'x' }, 1, 'x');

    expect(queryRaw).toHaveBeenCalled();
    expect(result).toEqual(updatedRow);
  });

  it('updateContent returns null when the expected version no longer matches', async () => {
    const queryRaw = jest.fn().mockResolvedValue([]);
    const repo = makeRepo({}, queryRaw);

    const result = await repo.updateContent('file-1', { text: 'x' }, 1, 'x');

    expect(result).toBeNull();
  });

  it('searchByWorkspace maps raw rows to FileSearchResult shape', async () => {
    const queryRaw = jest.fn().mockResolvedValue([
      {
        id: 'file-1',
        name: 'Notes.md',
        type: 'MARKDOWN',
        folderId: 'folder-1',
        snippet: 'a match',
      },
    ]);
    const repo = makeRepo({}, queryRaw);

    const result = await repo.searchByWorkspace('workspace-1', 'budget', 8);

    expect(queryRaw).toHaveBeenCalled();
    expect(result).toEqual([
      {
        fileId: 'file-1',
        name: 'Notes.md',
        type: 'MARKDOWN',
        folderId: 'folder-1',
        snippet: 'a match',
      },
    ]);
  });
});
