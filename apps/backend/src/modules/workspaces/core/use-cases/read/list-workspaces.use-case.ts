import type { WorkspaceDto } from '@mellon/shared';
import type { UserPlan } from '@mellon/shared';

import type { WorkspaceRepositoryContract } from '../../../types';
import {
  entitlementsForOwnerPlan,
  toWorkspaceDto,
} from '../../helpers/to-workspace-dto.helper';

export type ListWorkspacesDeps = {
  repository: Pick<WorkspaceRepositoryContract, 'findAllByUserId'>;
  findPlansByIds: (userIds: string[]) => Promise<Map<string, UserPlan>>;
};

export async function listWorkspacesUseCase(
  deps: ListWorkspacesDeps,
  userId: string,
): Promise<WorkspaceDto[]> {
  const workspaces = await deps.repository.findAllByUserId(userId);
  const ownerIds = [...new Set(workspaces.map((workspace) => workspace.ownerId))];
  const plans = await deps.findPlansByIds(ownerIds);
  return workspaces.map((workspace) =>
    toWorkspaceDto(
      workspace,
      workspace.memberRole,
      entitlementsForOwnerPlan(workspace.ownerId, plans),
    ),
  );
}
