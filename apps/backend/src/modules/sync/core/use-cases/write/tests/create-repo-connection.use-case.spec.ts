import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import type { RepoConnection } from '@prisma/client';

import type { GithubRepositoryOption } from '@mellon/shared';

import { createRepoConnectionUseCase } from '../create-repo-connection.use-case';

const created: RepoConnection = {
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

const repositories: GithubRepositoryOption[] = [
  { id: 1, fullName: 'acme/docs', defaultBranch: 'main', isPrivate: false },
  { id: 2, fullName: 'acme/other', defaultBranch: 'main', isPrivate: true },
];

const input = {
  workspaceId: 'workspace-1',
  installationId: 42,
  repoFullName: 'acme/docs',
  branch: 'main',
};

describe('createRepoConnectionUseCase', () => {
  it('creates a connection using the account login from the installation', async () => {
    const create = jest.fn().mockResolvedValue(created);

    const result = await createRepoConnectionUseCase(
      {
        repository: { findByWorkspaceAndRepo: jest.fn().mockResolvedValue(null), create },
        getInstallation: jest.fn().mockResolvedValue({ accountLogin: 'acme' }),
        listRepositories: jest.fn().mockResolvedValue(repositories),
      },
      input,
    );

    expect(create).toHaveBeenCalledWith({
      workspaceId: 'workspace-1',
      installationId: 42,
      accountLogin: 'acme',
      repoFullName: 'acme/docs',
      branch: 'main',
    });
    expect(result.id).toBe('connection-1');
  });

  it('rejects when the installation is not found', async () => {
    const create = jest.fn();

    await expect(
      createRepoConnectionUseCase(
        {
          repository: { findByWorkspaceAndRepo: jest.fn(), create },
          getInstallation: jest.fn().mockResolvedValue(null),
          listRepositories: jest.fn(),
        },
        input,
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(create).not.toHaveBeenCalled();
  });

  it('rejects when the repository is not accessible from the installation', async () => {
    const create = jest.fn();

    await expect(
      createRepoConnectionUseCase(
        {
          repository: { findByWorkspaceAndRepo: jest.fn(), create },
          getInstallation: jest.fn().mockResolvedValue({ accountLogin: 'acme' }),
          listRepositories: jest.fn().mockResolvedValue(repositories),
        },
        { ...input, repoFullName: 'acme/missing' },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(create).not.toHaveBeenCalled();
  });

  it('rejects a repository already connected to the workspace', async () => {
    const create = jest.fn();

    await expect(
      createRepoConnectionUseCase(
        {
          repository: { findByWorkspaceAndRepo: jest.fn().mockResolvedValue(created), create },
          getInstallation: jest.fn().mockResolvedValue({ accountLogin: 'acme' }),
          listRepositories: jest.fn().mockResolvedValue(repositories),
        },
        input,
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(create).not.toHaveBeenCalled();
  });
});
