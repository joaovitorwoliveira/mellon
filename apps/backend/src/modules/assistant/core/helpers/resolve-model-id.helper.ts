import { ServiceUnavailableException } from '@nestjs/common';

import type { UserPlan } from '@mellon/shared';

export type MoonshotModelIds = {
  free: string | undefined;
  paid: string | undefined;
};

export function resolveModelId(plan: UserPlan, models: MoonshotModelIds): string {
  const modelId = plan === 'PAID' ? models.paid : models.free;
  if (!modelId) {
    const envVar = plan === 'PAID' ? 'MOONSHOT_MODEL_PAID' : 'MOONSHOT_MODEL_FREE';
    throw new ServiceUnavailableException(
      `${envVar} is not configured; the assistant is unavailable.`,
    );
  }
  return modelId;
}
