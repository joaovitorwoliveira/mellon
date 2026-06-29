import type { PrismaService } from '../../../prisma/prisma.service';
import { FilesRepository } from '../files.repository';

type FileDelegate = {
  findFirst: jest.Mock;
  findMany: jest.Mock;
  create: jest.Mock;
  update: jest.Mock;
  delete: jest.Mock;
};

function makeRepo(file: Partial<FileDelegate>) {
  return new FilesRepository({ file } as unknown as PrismaService);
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
    });
  });

  it('findManyByWorkspace applies the folder filter when given', async () => {
    const findMany = jest.fn().mockResolvedValue([]);
    const repo = makeRepo({ findMany });

    await repo.findManyByWorkspace('workspace-1', 'folder-1');

    expect(findMany).toHaveBeenCalledWith({
      where: { workspaceId: 'workspace-1', folderId: 'folder-1' },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  });

  it('updateContent writes the content column', async () => {
    const update = jest.fn().mockResolvedValue({});
    const repo = makeRepo({ update });

    await repo.updateContent('file-1', { text: 'x' });

    expect(update).toHaveBeenCalledWith({
      where: { id: 'file-1' },
      data: { content: { text: 'x' } },
    });
  });
});
