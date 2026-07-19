import type { UserPlan } from '../common/types.js';

export type PlanEntitlements = {
  maxOwnedWorkspaces: number;
  maxMembersPerWorkspace: number;
  maxFilesPerWorkspace: number;
  maxLlmTokensPerMonth: number;
};

export const PLAN_ENTITLEMENTS: Record<UserPlan, PlanEntitlements> = {
  FREE: {
    maxOwnedWorkspaces: 3,
    maxMembersPerWorkspace: 5,
    maxFilesPerWorkspace: 500,
    maxLlmTokensPerMonth: 1_000_000,
  },
  PAID: {
    maxOwnedWorkspaces: 10,
    maxMembersPerWorkspace: 20,
    maxFilesPerWorkspace: 5000,
    maxLlmTokensPerMonth: Number.POSITIVE_INFINITY,
  },
};

export function entitlementsForPlan(plan: UserPlan): PlanEntitlements {
  return PLAN_ENTITLEMENTS[plan];
}

export const PLAN_LIMIT_ERROR_CODE = 'PLAN_LIMIT_REACHED' as const;

function planLabel(plan: UserPlan): string {
  return plan === 'PAID' ? 'paid' : 'free';
}

export function maxOwnedWorkspacesMessage(plan: UserPlan, limit: number): string {
  return `You can own at most ${limit} workspaces on the ${planLabel(plan)} plan.`;
}

export function maxMembersPerWorkspaceMessage(plan: UserPlan, limit: number): string {
  return `This workspace can have at most ${limit} members on the ${planLabel(plan)} plan.`;
}

export function maxFilesPerWorkspaceMessage(plan: UserPlan, limit: number): string {
  return `This workspace can have at most ${limit} files on the ${planLabel(plan)} plan.`;
}

export function maxLlmTokensPerMonthMessage(plan: UserPlan, limit: number): string {
  return `You can use at most ${limit} AI tokens per month on the ${planLabel(plan)} plan.`;
}
