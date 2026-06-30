import type { Invitation, Workspace, WorkspaceMember } from '@prisma/client';

export type WorkspaceContext = {
  workspaceId: string;
  isOwner: boolean;
  isSystemAdmin: boolean;
};

type MemberWithUser = WorkspaceMember & {
  user: { id: string; email: string };
};

export type WorkspaceRepositoryContract = {
  createWithOwner(input: { name: string; ownerId: string }): Promise<Workspace>;
  findById(id: string): Promise<Workspace | null>;
  findAllByUserId(userId: string): Promise<Workspace[]>;
  update(id: string, data: { name: string }): Promise<Workspace>;
  delete(id: string): Promise<void>;
  findMembers(workspaceId: string): Promise<MemberWithUser[]>;
  findMembership(
    workspaceId: string,
    userId: string,
  ): Promise<{ id: string } | null>;
  addMember(workspaceId: string, userId: string): Promise<void>;
  removeMember(workspaceId: string, userId: string): Promise<void>;
  findPendingInvitationByEmail(
    workspaceId: string,
    email: string,
  ): Promise<Invitation | null>;
};
