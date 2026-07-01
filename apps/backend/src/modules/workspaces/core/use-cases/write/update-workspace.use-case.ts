import { NotFoundException } from '@nestjs/common';
import type { WorkspaceDto } from '@mellon/shared';
import type { WorkspaceRepositoryContract } from '../../../types';
import { toWorkspaceDto } from '../../helpers/to-workspace-dto.helper';

export type UpdateWorkspaceDeps = {
  repository: Pick<
    WorkspaceRepositoryContract,
    'findById' | 'update' | 'findMembership'
  >;
};

export type UpdateWorkspaceInput = {
  id: string;
  callerId: string;
  name: string;
};

export async function updateWorkspaceUseCase(
  deps: UpdateWorkspaceDeps,
  input: UpdateWorkspaceInput,
): Promise<WorkspaceDto> {
  const workspace = await deps.repository.findById(input.id);
  if (!workspace) {
    throw new NotFoundException('Workspace not found');
  }

  const membership = await deps.repository.findMembership(
    input.id,
    input.callerId,
  );
  const role =
    membership?.role ??
    (workspace.ownerId === input.callerId ? 'OWNER' : 'MEMBER');

  const updated = await deps.repository.update(input.id, { name: input.name });
  return toWorkspaceDto(updated, role);
}
