import type { RepoConnection } from '@prisma/client';

import { listRepoConnectionsUseCase } from '../list-repo-connections.use-case';

const row: RepoConnection = {
  id: 'connection-1',
  workspaceId: 'workspace-1',
  installationId: 42,
  accountLogin: 'acme',
  repoFullName: 'acme/docs',
  branch: 'main',
  status: 'ACTIVE',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-02T00:00:00.000Z'),
};

describe('listRepoConnectionsUseCase', () => {
  it('maps the workspace connections to DTOs', async () => {
    const findManyByWorkspace = jest.fn().mockResolvedValue([row]);

    const result = await listRepoConnectionsUseCase(
      { repository: { findManyByWorkspace } },
      'workspace-1',
    );

    expect(findManyByWorkspace).toHaveBeenCalledWith('workspace-1');
    expect(result).toEqual([
      {
        id: 'connection-1',
        installationId: 42,
        accountLogin: 'acme',
        repoFullName: 'acme/docs',
        branch: 'main',
        status: 'ACTIVE',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-02T00:00:00.000Z',
      },
    ]);
  });
});
