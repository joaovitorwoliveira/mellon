import { NotFoundException } from '@nestjs/common';

import type { UserPlan, WorkspaceDto } from '@mellon/shared';

import type { WorkspaceRepositoryContract } from '../../../types';
import { entitlementsForOwnerPlan, toWorkspaceDto } from '../../helpers/to-workspace-dto.helper';

export type UpdateWorkspaceDeps = {
  repository: Pick<WorkspaceRepositoryContract, 'findById' | 'update' | 'findMembership'>;
  findPlansByIds: (userIds: string[]) => Promise<Map<string, UserPlan>>;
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

  const membership = await deps.repository.findMembership(input.id, input.callerId);
  const role = membership?.role ?? (workspace.ownerId === input.callerId ? 'OWNER' : 'MEMBER');

  const updated = await deps.repository.update(input.id, { name: input.name });
  const plans = await deps.findPlansByIds([workspace.ownerId]);
  const entitlements = entitlementsForOwnerPlan(workspace.ownerId, plans);
  return toWorkspaceDto(updated, role, entitlements);
}
