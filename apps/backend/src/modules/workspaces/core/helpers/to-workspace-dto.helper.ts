import type { WorkspaceDto, WorkspaceMemberDto } from '@mellon/shared';
import type { Workspace, WorkspaceMember } from '@prisma/client';

type MemberWithUser = WorkspaceMember & {
  user: { id: string; email: string };
};

export function toWorkspaceDto(
  workspace: Workspace,
  callerId: string,
): WorkspaceDto {
  return {
    id: workspace.id,
    name: workspace.name,
    ownerId: workspace.ownerId,
    isOwner: workspace.ownerId === callerId,
    createdAt: workspace.createdAt.toISOString(),
    updatedAt: workspace.updatedAt.toISOString(),
  };
}

export function toWorkspaceMemberDto(
  member: MemberWithUser,
  ownerId: string,
): WorkspaceMemberDto {
  return {
    id: member.id,
    userId: member.userId,
    email: member.user.email,
    isOwner: member.userId === ownerId,
    joinedAt: member.createdAt.toISOString(),
  };
}
