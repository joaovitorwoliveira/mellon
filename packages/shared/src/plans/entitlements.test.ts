import { describe, expect, it } from 'vitest';

import {
  entitlementsForPlan,
  maxFilesPerWorkspaceMessage,
  maxLlmTokensPerMonthMessage,
  maxMembersPerWorkspaceMessage,
  maxOwnedWorkspacesMessage,
  PLAN_ENTITLEMENTS,
} from './entitlements.js';

describe('entitlementsForPlan', () => {
  it('returns FREE limits', () => {
    expect(entitlementsForPlan('FREE')).toEqual(PLAN_ENTITLEMENTS.FREE);
  });

  it('returns PAID limits', () => {
    expect(entitlementsForPlan('PAID')).toEqual(PLAN_ENTITLEMENTS.PAID);
  });
});

describe('plan limit messages', () => {
  it('includes the plan name and limit', () => {
    expect(maxOwnedWorkspacesMessage('FREE', 3)).toBe(
      'You can own at most 3 workspaces on the free plan.',
    );
    expect(maxMembersPerWorkspaceMessage('PAID', 20)).toBe(
      'This workspace can have at most 20 members on the paid plan.',
    );
    expect(maxFilesPerWorkspaceMessage('FREE', 500)).toBe(
      'This workspace can have at most 500 files on the free plan.',
    );
    expect(maxLlmTokensPerMonthMessage('FREE', 1_000_000)).toBe(
      'You can use at most 1000000 AI tokens per month on the free plan.',
    );
  });
});

describe('maxLlmTokensPerMonth entitlement', () => {
  it('is finite for FREE and unlimited for PAID', () => {
    expect(PLAN_ENTITLEMENTS.FREE.maxLlmTokensPerMonth).toBe(1_000_000);
    expect(PLAN_ENTITLEMENTS.PAID.maxLlmTokensPerMonth).toBe(Number.POSITIVE_INFINITY);
  });
});
