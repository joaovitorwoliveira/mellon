import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';

import type {
  CreateRepoConnectionRequest,
  GithubRepositoryOption,
  RepoConnectionDto,
} from '@mellon/shared';

import type { InstallationInfo } from '../../../../../github-app/types';
import type { RepoConnectionRepositoryContract } from '../../../types';
import { toRepoConnectionDto } from '../../helpers/to-repo-connection-dto.helper';

export type CreateRepoConnectionDeps = {
  repository: Pick<RepoConnectionRepositoryContract, 'findByWorkspaceAndRepo' | 'create'>;
  getInstallation: (installationId: number) => Promise<InstallationInfo | null>;
  listRepositories: (installationId: number) => Promise<GithubRepositoryOption[]>;
};

export type CreateRepoConnectionInput = {
  workspaceId: string;
} & CreateRepoConnectionRequest;

export async function createRepoConnectionUseCase(
  deps: CreateRepoConnectionDeps,
  input: CreateRepoConnectionInput,
): Promise<RepoConnectionDto> {
  const installation = await deps.getInstallation(input.installationId);
  if (!installation) {
    throw new NotFoundException(
      `GitHub App installation ${input.installationId} was not found. Reinstall the app or choose another installation.`,
    );
  }

  const repositories = await deps.listRepositories(input.installationId);
  const match = repositories.find((repo) => repo.fullName === input.repoFullName);
  if (!match) {
    throw new BadRequestException(
      `Repository ${input.repoFullName} is not accessible from installation ${input.installationId}. Grant it access in the GitHub App settings.`,
    );
  }

  const existing = await deps.repository.findByWorkspaceAndRepo(
    input.workspaceId,
    input.repoFullName,
  );
  if (existing) {
    throw new ConflictException(
      `Repository ${input.repoFullName} is already connected to this workspace.`,
    );
  }

  const created = await deps.repository.create({
    workspaceId: input.workspaceId,
    installationId: input.installationId,
    accountLogin: installation.accountLogin,
    repoFullName: input.repoFullName,
    branch: input.branch,
  });
  return toRepoConnectionDto(created);
}
