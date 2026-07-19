import type { AssistantUsage } from '@prisma/client';

import { toAssistantUsageDto } from '../to-assistant-usage-dto.helper';

const periodStart = new Date('2026-07-01T00:00:00.000Z');

function usageRow(overrides: Partial<AssistantUsage> = {}): AssistantUsage {
  return {
    id: 'usage-1',
    workspaceId: 'workspace-1',
    periodStart,
    inputTokens: 1000,
    outputTokens: 500,
    createdAt: periodStart,
    updatedAt: periodStart,
    ...overrides,
  };
}

describe('toAssistantUsageDto', () => {
  it('sums input and output tokens and computes remaining against the limit', () => {
    const dto = toAssistantUsageDto(usageRow(), 10_000, periodStart);

    expect(dto.inputTokens).toBe(1000);
    expect(dto.outputTokens).toBe(500);
    expect(dto.totalTokens).toBe(1500);
    expect(dto.limit).toBe(10_000);
    expect(dto.remaining).toBe(8500);
    expect(dto.unlimited).toBe(false);
    expect(dto.periodStart).toBe('2026-07-01T00:00:00.000Z');
    expect(dto.periodEnd).toBe('2026-08-01T00:00:00.000Z');
  });

  it('treats a missing usage row as zero usage', () => {
    const dto = toAssistantUsageDto(null, 10_000, periodStart);

    expect(dto.inputTokens).toBe(0);
    expect(dto.outputTokens).toBe(0);
    expect(dto.remaining).toBe(10_000);
  });

  it('clamps remaining at zero once usage exceeds the limit', () => {
    const dto = toAssistantUsageDto(
      usageRow({ inputTokens: 9000, outputTokens: 2000 }),
      10_000,
      periodStart,
    );

    expect(dto.remaining).toBe(0);
  });

  it('serializes an unlimited (Infinity) limit as a JSON-safe finite number', () => {
    const dto = toAssistantUsageDto(usageRow(), Number.POSITIVE_INFINITY, periodStart);

    expect(dto.unlimited).toBe(true);
    expect(Number.isFinite(dto.limit)).toBe(true);
    const roundTripped = JSON.parse(JSON.stringify(dto)) as { limit: number; unlimited: boolean };
    expect(roundTripped.limit).toBe(dto.limit);
    expect(roundTripped.unlimited).toBe(true);
    expect(dto.remaining).toBe(dto.limit);
  });
});
