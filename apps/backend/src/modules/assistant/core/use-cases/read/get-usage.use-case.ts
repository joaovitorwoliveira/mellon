import { entitlementsForPlan, type AssistantUsageDto, type UserPlan } from '@mellon/shared';

import { resolvePlan } from '../../../../../common/helpers/plan-limit.helper';
import type { AssistantRepositoryContract } from '../../../types';
import { toAssistantUsageDto } from '../../helpers/to-assistant-usage-dto.helper';
import { getUtcMonthStart } from '../../helpers/usage-period.helper';

export type GetUsageDeps = {
  repository: Pick<AssistantRepositoryContract, 'findUsageForPeriod'>;
  findOwnerPlan: (workspaceId: string) => Promise<UserPlan | null>;
  now: () => Date;
};

export type GetUsageInput = {
  workspaceId: string;
};

export async function getUsageUseCase(
  deps: GetUsageDeps,
  input: GetUsageInput,
): Promise<AssistantUsageDto> {
  const plan = resolvePlan(await deps.findOwnerPlan(input.workspaceId));
  const entitlements = entitlementsForPlan(plan);
  const periodStart = getUtcMonthStart(deps.now());
  const usage = await deps.repository.findUsageForPeriod(input.workspaceId, periodStart);
  return toAssistantUsageDto(usage, entitlements.maxLlmTokensPerMonth, periodStart);
}
