import { NotFoundException } from '@nestjs/common';

import type { RepoConnectionRepositoryContract } from '../../../types';

export type DeleteRepoConnectionDeps = {
  repository: Pick<RepoConnectionRepositoryContract, 'findByWorkspaceAndId' | 'delete'>;
};

export type DeleteRepoConnectionInput = {
  workspaceId: string;
  id: string;
};

export async function deleteRepoConnectionUseCase(
  deps: DeleteRepoConnectionDeps,
  input: DeleteRepoConnectionInput,
): Promise<void> {
  const existing = await deps.repository.findByWorkspaceAndId(input.workspaceId, input.id);
  if (!existing) {
    throw new NotFoundException('Repo connection not found');
  }
  await deps.repository.delete(existing.id);
}
