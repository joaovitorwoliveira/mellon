import type { RepoConnection } from '@prisma/client';

import { selectMatchingConnections } from '../select-matching-connections.helper';

const ISO = '2026-01-01T00:00:00.000Z';

function connection(overrides: Partial<RepoConnection>): RepoConnection {
  return {
    id: 'connection-1',
    workspaceId: 'workspace-1',
    installationId: 42,
    accountLogin: 'acme',
    repoFullName: 'acme/docs',
    branch: 'main',
    status: 'ACTIVE',
    createdAt: new Date(ISO),
    updatedAt: new Date(ISO),
    ...overrides,
  };
}

const info = { installationId: 42, repoFullName: 'acme/docs', branch: 'main' };

describe('selectMatchingConnections', () => {
  it('returns connections matching installation, repo and branch', () => {
    const match = connection({ id: 'match' });
    const connections = [
      match,
      connection({ id: 'other-repo', repoFullName: 'acme/other' }),
      connection({ id: 'other-branch', branch: 'develop' }),
      connection({ id: 'other-installation', installationId: 99 }),
    ];

    expect(selectMatchingConnections(connections, info)).toEqual([match]);
  });

  it('returns every connection that matches (multiple workspaces on one repo)', () => {
    const connections = [
      connection({ id: 'ws-a', workspaceId: 'workspace-a' }),
      connection({ id: 'ws-b', workspaceId: 'workspace-b' }),
    ];

    expect(selectMatchingConnections(connections, info)).toHaveLength(2);
  });

  it('returns an empty array when nothing matches', () => {
    expect(selectMatchingConnections([connection({ branch: 'develop' })], info)).toEqual([]);
  });
});
