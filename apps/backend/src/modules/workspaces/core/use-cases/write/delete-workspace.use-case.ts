import { NotFoundException } from '@nestjs/common';

import type { WorkspaceRepositoryContract } from '../../../types';

export type DeleteWorkspaceDeps = {
  repository: Pick<WorkspaceRepositoryContract, 'findById' | 'delete'>;
};

export type DeleteWorkspaceInput = { id: string };

export async function deleteWorkspaceUseCase(
  deps: DeleteWorkspaceDeps,
  input: DeleteWorkspaceInput,
): Promise<void> {
  const workspace = await deps.repository.findById(input.id);
  if (!workspace) {
    throw new NotFoundException('Workspace not found');
  }
  await deps.repository.delete(input.id);
}
