import { ConflictException, NotFoundException } from '@nestjs/common';
import type { SyncedFolderBinding, WritebackPr } from '@prisma/client';

import { unlinkSyncedFolderBindingUseCase } from '../unlink-synced-folder-binding.use-case';

const ISO = '2026-01-01T00:00:00.000Z';

const existing: SyncedFolderBinding = {
  id: 'binding-1',
  repoConnectionId: 'connection-1',
  folderId: 'folder-root',
  repoPath: 'docs',
  createdAt: new Date(ISO),
  updatedAt: new Date(ISO),
};

const openPr: WritebackPr = {
  id: 'pr-1',
  bindingId: 'binding-1',
  number: 9,
  headBranch: 'mellon-writeback/binding-1/1-abcdef',
  htmlUrl: 'https://github.com/acme/docs/pull/9',
  baseSha: 'base-sha',
  status: 'OPEN',
  createdById: 'user-1',
  createdAt: new Date(ISO),
  updatedAt: new Date(ISO),
};

describe('unlinkSyncedFolderBindingUseCase', () => {
  it('deletes a binding that belongs to the workspace and has no open writeback pr', async () => {
    const deleteBinding = jest.fn().mockResolvedValue(undefined);

    await unlinkSyncedFolderBindingUseCase(
      {
        repository: {
          findBindingByWorkspaceAndId: jest.fn().mockResolvedValue(existing),
          findOpenWritebackPrsByBinding: jest.fn().mockResolvedValue([]),
          deleteBinding,
        },
      },
      { workspaceId: 'workspace-1', id: 'binding-1' },
    );

    expect(deleteBinding).toHaveBeenCalledWith('binding-1');
  });

  it('rejects when the binding does not belong to the workspace', async () => {
    const deleteBinding = jest.fn();

    await expect(
      unlinkSyncedFolderBindingUseCase(
        {
          repository: {
            findBindingByWorkspaceAndId: jest.fn().mockResolvedValue(null),
            findOpenWritebackPrsByBinding: jest.fn(),
            deleteBinding,
          },
        },
        { workspaceId: 'workspace-1', id: 'gone' },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(deleteBinding).not.toHaveBeenCalled();
  });

  it('rejects with 409 naming the open pull request instead of unlinking', async () => {
    const deleteBinding = jest.fn();
    const deps = {
      repository: {
        findBindingByWorkspaceAndId: jest.fn().mockResolvedValue(existing),
        findOpenWritebackPrsByBinding: jest.fn().mockResolvedValue([openPr]),
        deleteBinding,
      },
    };
    const call = () =>
      unlinkSyncedFolderBindingUseCase(deps, { workspaceId: 'workspace-1', id: 'binding-1' });

    await expect(call()).rejects.toBeInstanceOf(ConflictException);
    await expect(call()).rejects.toThrow(/#9/);
    expect(deleteBinding).not.toHaveBeenCalled();
  });
});
