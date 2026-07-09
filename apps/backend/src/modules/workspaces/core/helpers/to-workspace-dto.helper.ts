import type { Workspace, WorkspaceMember, WorkspaceRole } from '@prisma/client';

import type { PlanEntitlements, WorkspaceDto, WorkspaceMemberDto, WorkspaceRole as SharedWorkspaceRole } from '@mellon/shared';
import { entitlementsForPlan } from '@mellon/shared';

type MemberWithUser = WorkspaceMember & {
  user: { id: string; email: string };
};

export function toWorkspaceDto(
  workspace: Workspace,
  callerRole: SharedWorkspaceRole,
  entitlements: PlanEntitlements,
): WorkspaceDto {
  return {
    id: workspace.id,
    name: workspace.name,
    ownerId: workspace.ownerId,
    role: callerRole,
    isOwner: callerRole === 'OWNER',
    entitlements,
    createdAt: workspace.createdAt.toISOString(),
    updatedAt: workspace.updatedAt.toISOString(),
  };
}

export function entitlementsForOwnerPlan(
  ownerId: string,
  plans: Map<string, import('@mellon/shared').UserPlan>,
): PlanEntitlements {
  const plan = plans.get(ownerId) ?? 'FREE';
  return entitlementsForPlan(plan);
}

export function toWorkspaceMemberDto(member: MemberWithUser, ownerId: string): WorkspaceMemberDto {
  return {
    id: member.id,
    userId: member.userId,
    email: member.user.email,
    role: member.role,
    isOwner: member.userId === ownerId,
    joinedAt: member.createdAt.toISOString(),
  };
}
