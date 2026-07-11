import type { Invitation, Workspace, WorkspaceMember, WorkspaceRole } from '@prisma/client';

import type { Locale } from '@mellon/shared';

export type WorkspaceContext = {
  workspaceId: string;
  role: WorkspaceRole | null;
  isOwner: boolean;
  isSystemAdmin: boolean;
};

type MemberWithUser = WorkspaceMember & {
  user: { id: string; email: string };
};

type WorkspaceWithMemberRole = Workspace & { memberRole: WorkspaceRole };

export type WorkspaceRepositoryContract = {
  createWithOwner(input: { name: string; ownerId: string; locale?: Locale }): Promise<Workspace>;
  countOwnedByUser(userId: string): Promise<number>;
  countMembers(workspaceId: string): Promise<number>;
  findById(id: string): Promise<Workspace | null>;
  findAllByUserId(userId: string): Promise<WorkspaceWithMemberRole[]>;
  update(id: string, data: { name: string }): Promise<Workspace>;
  delete(id: string): Promise<void>;
  findMembers(workspaceId: string): Promise<MemberWithUser[]>;
  findMembership(
    workspaceId: string,
    userId: string,
  ): Promise<{ id: string; role: WorkspaceRole } | null>;
  addMember(workspaceId: string, userId: string, role?: WorkspaceRole): Promise<void>;
  removeMember(workspaceId: string, userId: string): Promise<void>;
  updateMemberRole(workspaceId: string, userId: string, role: WorkspaceRole): Promise<void>;
  findPendingInvitationByEmail(workspaceId: string, email: string): Promise<Invitation | null>;
};
