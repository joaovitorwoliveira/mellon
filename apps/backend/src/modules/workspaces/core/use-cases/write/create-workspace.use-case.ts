import { ForbiddenException } from '@nestjs/common';

import { MAX_OWNED_WORKSPACES, type WorkspaceDto } from '@mellon/shared';

import type { WorkspaceRepositoryContract } from '../../../types';
import { toWorkspaceDto } from '../../helpers/to-workspace-dto.helper';

export type CreateWorkspaceDeps = {
  repository: Pick<WorkspaceRepositoryContract, 'createWithOwner' | 'countOwnedByUser'>;
};

export type CreateWorkspaceInput = { name: string; ownerId: string };

export async function createWorkspaceUseCase(
  deps: CreateWorkspaceDeps,
  input: CreateWorkspaceInput,
): Promise<WorkspaceDto> {
  const owned = await deps.repository.countOwnedByUser(input.ownerId);
  if (owned >= MAX_OWNED_WORKSPACES) {
    throw new ForbiddenException(`You can own at most ${MAX_OWNED_WORKSPACES} workspaces.`);
  }

  const workspace = await deps.repository.createWithOwner({
    name: input.name,
    ownerId: input.ownerId,
  });
  return toWorkspaceDto(workspace, 'OWNER');
}
