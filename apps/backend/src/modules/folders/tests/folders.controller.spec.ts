import type { FolderDto } from '@mellon/shared';
import type { AuthenticatedUser } from '../../auth/types';
import type { WorkspaceContext } from '../../workspaces/types';
import { FoldersController } from '../folders.controller';
import type { FoldersService } from '../folders.service';

const user: AuthenticatedUser = { userId: 'user-1', email: 'a@b.com' };
const workspace: WorkspaceContext = {
  workspaceId: 'workspace-1',
  role: 'OWNER',
  isOwner: true,
  isSystemAdmin: false,
};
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
  it('create forwards the workspace id and user id to the service', async () => {
    const create = jest.fn().mockResolvedValue(folder);
    const controller = makeController({ create });
    const dto = { name: 'Docs' };

    await expect(controller.create(user, workspace, dto)).resolves.toBe(folder);
    expect(create).toHaveBeenCalledWith(
      'workspace-1',
      'user-1',
      dto,
      undefined,
    );
  });

  it('list passes the workspace id', async () => {
    const list = jest.fn().mockResolvedValue([folder]);
    const controller = makeController({ list });

    await expect(controller.list(workspace)).resolves.toEqual([folder]);
    expect(list).toHaveBeenCalledWith('workspace-1');
  });

  it('move forwards id and dto', async () => {
    const move = jest.fn().mockResolvedValue(folder);
    const controller = makeController({ move });
    const dto = { parentId: 'target' };

    await controller.move(user, workspace, 'folder-1', dto);
    expect(move).toHaveBeenCalledWith(
      'workspace-1',
      'folder-1',
      'user-1',
      dto,
      undefined,
    );
  });

  it('remove delegates to the service', async () => {
    const remove = jest.fn().mockResolvedValue(undefined);
    const controller = makeController({ remove });

    await controller.remove(user, workspace, 'folder-1');
    expect(remove).toHaveBeenCalledWith(
      'workspace-1',
      'folder-1',
      'user-1',
      undefined,
    );
  });
});
