import type { RepoConnection } from '@prisma/client';

import { toRepoConnectionDto } from '../to-repo-connection-dto.helper';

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

describe('toRepoConnectionDto', () => {
  it('maps a row to the DTO with ISO timestamps', () => {
    expect(toRepoConnectionDto(row)).toEqual({
      id: 'connection-1',
      installationId: 42,
      accountLogin: 'acme',
      repoFullName: 'acme/docs',
      branch: 'main',
      status: 'ACTIVE',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    });
  });
});
