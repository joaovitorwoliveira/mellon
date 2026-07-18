import type { FileWithContentDto } from '@mellon/shared';

import type { AuthenticatedUser } from '../../auth/types';
import type { WorkspaceContext } from '../../workspaces/types';
import { FilesController } from '../files.controller';
import type { FilesService } from '../files.service';

const user: AuthenticatedUser = { userId: 'user-1', email: 'a@b.com' };
const workspace: WorkspaceContext = {
  workspaceId: 'workspace-1',
  role: 'OWNER',
  isOwner: true,
  isSystemAdmin: false,
};
const file: FileWithContentDto = {
  id: 'file-1',
  name: 'note.md',
  type: 'MARKDOWN',
  folderId: null,
  sortOrder: 0,
  contentVersion: 1,
  content: { markdown: '' },
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

function makeController(service: Partial<FilesService>) {
  return new FilesController(service as FilesService);
}

describe('FilesController', () => {
  it('create forwards the workspace id, user id and dto', async () => {
    const create = jest.fn().mockResolvedValue(file);
    const controller = makeController({ create });
    const dto = { name: 'note.md', type: 'MARKDOWN' as const };

    await expect(controller.create(user, workspace, dto)).resolves.toBe(file);
    expect(create).toHaveBeenCalledWith('workspace-1', 'user-1', dto, undefined);
  });

  it('list forwards the optional folder filter', async () => {
    const list = jest.fn().mockResolvedValue([file]);
    const controller = makeController({ list });

    await controller.list(workspace, 'folder-1');
    expect(list).toHaveBeenCalledWith('workspace-1', 'folder-1');
  });

  it('search forwards the workspace id and query to the service', async () => {
    const search = jest.fn().mockResolvedValue([]);
    const controller = makeController({ search });

    await controller.search(workspace, { q: 'budget' });
    expect(search).toHaveBeenCalledWith('workspace-1', 'budget');
  });

  it('updateContent passes content, version, actor and socket id through', async () => {
    const updateContent = jest.fn().mockResolvedValue(file);
    const controller = makeController({ updateContent });

    await controller.updateContent(
      user,
      workspace,
      'file-1',
      {
        content: { text: 'x' },
        expectedContentVersion: 1,
      },
      'socket-1',
    );
    expect(updateContent).toHaveBeenCalledWith(
      'workspace-1',
      'file-1',
      { text: 'x' },
      1,
      'user-1',
      'socket-1',
    );
  });

  it('remove delegates to the service', async () => {
    const remove = jest.fn().mockResolvedValue(undefined);
    const controller = makeController({ remove });

    await controller.remove(user, workspace, 'file-1');
    expect(remove).toHaveBeenCalledWith('workspace-1', 'file-1', 'user-1', undefined);
  });

  it('getBacklinks forwards the workspace id and file id', async () => {
    const getBacklinks = jest.fn().mockResolvedValue([]);
    const controller = makeController({ getBacklinks });

    await controller.getBacklinks(workspace, 'file-1');
    expect(getBacklinks).toHaveBeenCalledWith('workspace-1', 'file-1');
  });
});
