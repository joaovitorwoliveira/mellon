import { NotFoundException } from '@nestjs/common';
import type { RepoConnection } from '@prisma/client';

import { deleteRepoConnectionUseCase } from '../delete-repo-connection.use-case';

const existing: RepoConnection = {
  id: 'connection-1',
  workspaceId: 'workspace-1',
  installationId: 42,
  accountLogin: 'acme',
  repoFullName: 'acme/docs',
  branch: 'main',
  status: 'ACTIVE',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

describe('deleteRepoConnectionUseCase', () => {
  it('deletes a connection that belongs to the workspace', async () => {
    const remove = jest.fn().mockResolvedValue(undefined);

    await deleteRepoConnectionUseCase(
      {
        repository: {
          findByWorkspaceAndId: jest.fn().mockResolvedValue(existing),
          delete: remove,
        },
      },
      { workspaceId: 'workspace-1', id: 'connection-1' },
    );

    expect(remove).toHaveBeenCalledWith('connection-1');
  });

  it('rejects when the connection does not belong to the workspace', async () => {
    const remove = jest.fn();

    await expect(
      deleteRepoConnectionUseCase(
        {
          repository: { findByWorkspaceAndId: jest.fn().mockResolvedValue(null), delete: remove },
        },
        { workspaceId: 'workspace-1', id: 'gone' },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(remove).not.toHaveBeenCalled();
  });
});
