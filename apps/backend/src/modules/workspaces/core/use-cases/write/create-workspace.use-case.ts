import type { WorkspaceDto } from '@mellon/shared';
import type { WorkspaceRepositoryContract } from '../../../types';
import { toWorkspaceDto } from '../../helpers/to-workspace-dto.helper';

export type CreateWorkspaceDeps = {
  repository: Pick<WorkspaceRepositoryContract, 'createWithOwner'>;
};

export type CreateWorkspaceInput = { name: string; ownerId: string };

export async function createWorkspaceUseCase(
  deps: CreateWorkspaceDeps,
  input: CreateWorkspaceInput,
): Promise<WorkspaceDto> {
  const workspace = await deps.repository.createWithOwner({
    name: input.name,
    ownerId: input.ownerId,
  });
  return toWorkspaceDto(workspace, input.ownerId);
}
