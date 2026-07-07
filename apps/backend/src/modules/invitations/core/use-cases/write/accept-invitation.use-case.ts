import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';

import type { InvitationDto } from '@mellon/shared';

import type { InvitationRepositoryContract } from '../../../types';
import { toInvitationDto } from '../../helpers/to-invitation-dto.helper';

export type AcceptInvitationDeps = {
  repository: Pick<InvitationRepositoryContract, 'findById' | 'updateStatus'>;
  findMembership: (workspaceId: string, userId: string) => Promise<{ id: string } | null>;
  addWorkspaceMember: (
    workspaceId: string,
    userId: string,
    role: import('@prisma/client').WorkspaceRole,
  ) => Promise<void>;
  isEmailVerified: (userId: string) => Promise<boolean>;
};

export type AcceptInvitationInput = {
  invitationId: string;
  callerEmail: string;
  callerId: string;
};

export async function acceptInvitationUseCase(
  deps: AcceptInvitationDeps,
  input: AcceptInvitationInput,
): Promise<InvitationDto> {
  const invitation = await deps.repository.findById(input.invitationId);
  if (!invitation) {
    throw new NotFoundException('Invitation not found');
  }
  if (invitation.email !== input.callerEmail.toLowerCase()) {
    throw new ForbiddenException('This invitation is not for your account');
  }
  if (invitation.status !== 'PENDING') {
    throw new ConflictException(`Invitation is no longer pending (status: ${invitation.status})`);
  }

  const verified = await deps.isEmailVerified(input.callerId);
  if (!verified) {
    throw new ForbiddenException('Verify your email address to accept invitations');
  }

  const existing = await deps.findMembership(invitation.workspaceId, input.callerId);
  if (!existing) {
    await deps.addWorkspaceMember(invitation.workspaceId, input.callerId, invitation.role);
  }

  const updated = await deps.repository.updateStatus(input.invitationId, 'ACCEPTED');
  return toInvitationDto({ ...updated, workspace: invitation.workspace });
}
