import type { FolderDto } from '@mellon/shared';
import type { AuthenticatedUser } from '../../auth/types';
import { FoldersController } from '../folders.controller';
import type { FoldersService } from '../folders.service';

const user: AuthenticatedUser = { userId: 'owner-1', email: 'a@b.com' };
const folder: FolderDto = {
  id: 'folder-1',
  name: 'Docs',
  parentId: null,
  sortOrder: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

function makeController(service: Partial<FoldersService>) {
  return new FoldersController(service as FoldersService);
}

describe('FoldersController', () => {
  it('create forwards the owner id and dto to the service', async () => {
    const create = jest.fn().mockResolvedValue(folder);
    const controller = makeController({ create });
    const dto = { name: 'Docs' };

    await expect(controller.create(user, dto)).resolves.toBe(folder);
    expect(create).toHaveBeenCalledWith('owner-1', dto);
  });

  it('list passes the owner id', async () => {
    const list = jest.fn().mockResolvedValue([folder]);
    const controller = makeController({ list });

    await expect(controller.list(user)).resolves.toEqual([folder]);
    expect(list).toHaveBeenCalledWith('owner-1');
  });

  it('move forwards id and dto', async () => {
    const move = jest.fn().mockResolvedValue(folder);
    const controller = makeController({ move });
    const dto = { parentId: 'target' };

    await controller.move(user, 'folder-1', dto);
    expect(move).toHaveBeenCalledWith('owner-1', 'folder-1', dto);
  });

  it('remove delegates to the service', async () => {
    const remove = jest.fn().mockResolvedValue(undefined);
    const controller = makeController({ remove });

    await controller.remove(user, 'folder-1');
    expect(remove).toHaveBeenCalledWith('owner-1', 'folder-1');
  });
});
