import type { Id, InvitationStatus, WorkspaceRole } from '../common/types.js';
import type { PlanEntitlements } from '../plans/entitlements.js';

export type WorkspaceDto = {
  id: Id;
  name: string;
  ownerId: Id;
  role: WorkspaceRole;
  isOwner: boolean;
  entitlements: PlanEntitlements;
  createdAt: string;
  updatedAt: string;
};

export type WorkspaceMemberDto = {
  id: Id;
  userId: Id;
  email: string;
  role: WorkspaceRole;
  isOwner: boolean;
  joinedAt: string;
};

export type InvitationDto = {
  id: Id;
  workspaceId: Id;
  workspaceName: string;
  email: string;
  status: InvitationStatus;
  role: WorkspaceRole;
  invitedById: Id;
  respondedAt: string | null;
  createdAt: string;
  emailDelivered?: boolean;
};

export type CreateWorkspaceRequest = { name: string };
export type UpdateWorkspaceRequest = { name: string };
export type InviteMemberRequest = { email: string; role?: WorkspaceRole };
export type UpdateMemberRoleRequest = { role: WorkspaceRole };
