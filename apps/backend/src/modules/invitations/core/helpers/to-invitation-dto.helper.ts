import type { Invitation, Workspace } from '@prisma/client';

import type { InvitationDto } from '@mellon/shared';

type InvitationWithWorkspace = Invitation & { workspace: Workspace };

export function toInvitationDto(invitation: InvitationWithWorkspace): InvitationDto {
  return {
    id: invitation.id,
    workspaceId: invitation.workspaceId,
    workspaceName: invitation.workspace.name,
    email: invitation.email,
    status: invitation.status,
    role: invitation.role,
    invitedById: invitation.invitedById,
    respondedAt: invitation.respondedAt?.toISOString() ?? null,
    createdAt: invitation.createdAt.toISOString(),
  };
}

export function toInvitationDtoPlain(invitation: Invitation, workspaceName: string): InvitationDto {
  return {
    id: invitation.id,
    workspaceId: invitation.workspaceId,
    workspaceName,
    email: invitation.email,
    status: invitation.status,
    role: invitation.role,
    invitedById: invitation.invitedById,
    respondedAt: invitation.respondedAt?.toISOString() ?? null,
    createdAt: invitation.createdAt.toISOString(),
  };
}
