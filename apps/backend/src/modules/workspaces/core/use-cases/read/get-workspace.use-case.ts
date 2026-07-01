import { NotFoundException } from '@nestjs/common';
import type { WorkspaceDto } from '@mellon/shared';
import type { WorkspaceRepositoryContract } from '../../../types';
import { toWorkspaceDto } from '../../helpers/to-workspace-dto.helper';

export type GetWorkspaceDeps = {
  repository: Pick<WorkspaceRepositoryContract, 'findById' | 'findMembership'>;
};

export type GetWorkspaceInput = { id: string; callerId: string };

export async function getWorkspaceUseCase(
  deps: GetWorkspaceDeps,
  input: GetWorkspaceInput,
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

  return toWorkspaceDto(workspace, role);
}
