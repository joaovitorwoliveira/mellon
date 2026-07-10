import {
  entitlementsForPlan,
  maxOwnedWorkspacesMessage,
  type Locale,
  type UserPlan,
  type WorkspaceDto,
} from '@mellon/shared';

import {
  resolvePlan,
  throwPlanLimitReached,
} from '../../../../../common/helpers/plan-limit.helper';
import type { WorkspaceRepositoryContract } from '../../../types';
import { toWorkspaceDto } from '../../helpers/to-workspace-dto.helper';

export type CreateWorkspaceDeps = {
  repository: Pick<WorkspaceRepositoryContract, 'createWithOwner' | 'countOwnedByUser'>;
  findPlanById: (userId: string) => Promise<UserPlan | null>;
};

export type CreateWorkspaceInput = { name: string; ownerId: string; locale?: Locale };

export async function createWorkspaceUseCase(
  deps: CreateWorkspaceDeps,
  input: CreateWorkspaceInput,
): Promise<WorkspaceDto> {
  const plan = resolvePlan(await deps.findPlanById(input.ownerId));
  const entitlements = entitlementsForPlan(plan);
  const owned = await deps.repository.countOwnedByUser(input.ownerId);
  if (owned >= entitlements.maxOwnedWorkspaces) {
    throwPlanLimitReached(
      'maxOwnedWorkspaces',
      maxOwnedWorkspacesMessage(plan, entitlements.maxOwnedWorkspaces),
    );
  }

  const workspace = await deps.repository.createWithOwner({
    name: input.name,
    ownerId: input.ownerId,
    locale: input.locale,
  });
  return toWorkspaceDto(workspace, 'OWNER', entitlements);
}
