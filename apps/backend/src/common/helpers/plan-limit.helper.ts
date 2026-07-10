import { ForbiddenException } from '@nestjs/common';

import {
  PLAN_LIMIT_ERROR_CODE,
  type PlanEntitlements,
  type UserPlan,
} from '@mellon/shared';

export function throwPlanLimitReached(
  entitlement: keyof PlanEntitlements,
  message: string,
): never {
  throw new ForbiddenException({
    message,
    code: PLAN_LIMIT_ERROR_CODE,
    entitlement,
  });
}

export function resolvePlan(plan: UserPlan | null | undefined): UserPlan {
  return plan ?? 'FREE';
}
