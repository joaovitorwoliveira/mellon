import type { UserPlan } from '../common/types.js';

export type PlanEntitlements = {
  maxOwnedWorkspaces: number;
  maxMembersPerWorkspace: number;
  maxFilesPerWorkspace: number;
};

export const PLAN_ENTITLEMENTS: Record<UserPlan, PlanEntitlements> = {
  FREE: {
    maxOwnedWorkspaces: 3,
    maxMembersPerWorkspace: 5,
    maxFilesPerWorkspace: 500,
  },
  PAID: {
    maxOwnedWorkspaces: 10,
    maxMembersPerWorkspace: 20,
    maxFilesPerWorkspace: 5000,
  },
};

export function entitlementsForPlan(plan: UserPlan): PlanEntitlements {
  return PLAN_ENTITLEMENTS[plan];
}

export const PLAN_LIMIT_ERROR_CODE = 'PLAN_LIMIT_REACHED' as const;

export type PlanLimitErrorBody = {
  message: string;
  code: typeof PLAN_LIMIT_ERROR_CODE;
  entitlement: keyof PlanEntitlements;
};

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
