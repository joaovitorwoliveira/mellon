import type { FileWithContentDto } from '@mellon/shared';
import type { AuthenticatedUser } from '../../auth/types';
import type { WorkspaceContext } from '../../workspaces/types';
import { FilesController } from '../files.controller';
import type { FilesService } from '../files.service';

const user: AuthenticatedUser = { userId: 'user-1', email: 'a@b.com' };
const workspace: WorkspaceContext = {
  workspaceId: 'workspace-1',
  isOwner: true,
  isSystemAdmin: false,
};
const file: FileWithContentDto = {
  id: 'file-1',
  name: 'note.txt',
  type: 'TEXT',
  folderId: null,
  sortOrder: 0,
  content: { text: '' },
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
    const dto = { name: 'note.txt', type: 'TEXT' as const };

    await expect(controller.create(user, workspace, dto)).resolves.toBe(file);
    expect(create).toHaveBeenCalledWith('workspace-1', 'user-1', dto);
  });

  it('list forwards the optional folder filter', async () => {
    const list = jest.fn().mockResolvedValue([file]);
    const controller = makeController({ list });

    await controller.list(workspace, 'folder-1');
    expect(list).toHaveBeenCalledWith('workspace-1', 'folder-1');
  });

  it('updateContent passes only the content payload through', async () => {
    const updateContent = jest.fn().mockResolvedValue(file);
    const controller = makeController({ updateContent });

    await controller.updateContent(workspace, 'file-1', {
      content: { text: 'x' },
    });
    expect(updateContent).toHaveBeenCalledWith('workspace-1', 'file-1', {
      text: 'x',
    });
  });

  it('remove delegates to the service', async () => {
    const remove = jest.fn().mockResolvedValue(undefined);
    const controller = makeController({ remove });

    await controller.remove(workspace, 'file-1');
    expect(remove).toHaveBeenCalledWith('workspace-1', 'file-1');
  });
});
