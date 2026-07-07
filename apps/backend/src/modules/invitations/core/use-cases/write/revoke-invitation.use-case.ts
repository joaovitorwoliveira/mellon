import { ConflictException, NotFoundException } from '@nestjs/common';

import type { UserEvent } from '@mellon/shared';

import type { InvitationRepositoryContract } from '../../../types';

export type RevokeInvitationDeps = {
  repository: Pick<InvitationRepositoryContract, 'findById' | 'updateStatus'>;
  findUserIdByEmail: (email: string) => Promise<string | null>;
  notifyUser: (userId: string, event: UserEvent) => void;
};

export type RevokeInvitationInput = {
  invitationId: string;
  workspaceId: string;
};

export async function revokeInvitationUseCase(
  deps: RevokeInvitationDeps,
  input: RevokeInvitationInput,
): Promise<void> {
  const invitation = await deps.repository.findById(input.invitationId);
  if (!invitation || invitation.workspaceId !== input.workspaceId) {
    throw new NotFoundException('Invitation not found');
  }
  if (invitation.status !== 'PENDING') {
    throw new ConflictException(`Invitation is no longer pending (status: ${invitation.status})`);
  }
  await deps.repository.updateStatus(input.invitationId, 'REVOKED');

  const userId = await deps.findUserIdByEmail(invitation.email);
  if (userId) {
    deps.notifyUser(userId, {
      type: 'invitation.revoked',
      workspaceName: invitation.workspace.name,
    });
  }
}
