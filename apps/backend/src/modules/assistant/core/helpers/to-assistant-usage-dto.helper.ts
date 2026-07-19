import type { AssistantUsage } from '@prisma/client';

import { ASSISTANT_USAGE_UNLIMITED_SENTINEL, type AssistantUsageDto } from '@mellon/shared';

import { getUtcNextMonthStart } from './usage-period.helper';

export function toAssistantUsageDto(
  usage: AssistantUsage | null,
  limit: number,
  periodStart: Date,
): AssistantUsageDto {
  const inputTokens = usage?.inputTokens ?? 0;
  const outputTokens = usage?.outputTokens ?? 0;
  const totalTokens = inputTokens + outputTokens;
  const unlimited = !Number.isFinite(limit);
  const jsonSafeLimit = unlimited ? ASSISTANT_USAGE_UNLIMITED_SENTINEL : limit;

  return {
    inputTokens,
    outputTokens,
    totalTokens,
    limit: jsonSafeLimit,
    remaining: unlimited ? jsonSafeLimit : Math.max(0, jsonSafeLimit - totalTokens),
    unlimited,
    periodStart: periodStart.toISOString(),
    periodEnd: getUtcNextMonthStart(periodStart).toISOString(),
  };
}
