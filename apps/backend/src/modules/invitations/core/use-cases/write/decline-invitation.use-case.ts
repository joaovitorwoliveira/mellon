import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import type { InvitationDto } from '@mellon/shared';
import type { InvitationRepositoryContract } from '../../../types';
import { toInvitationDto } from '../../helpers/to-invitation-dto.helper';

export type DeclineInvitationDeps = {
  repository: Pick<InvitationRepositoryContract, 'findById' | 'updateStatus'>;
};

export type DeclineInvitationInput = {
  invitationId: string;
  callerEmail: string;
};

export async function declineInvitationUseCase(
  deps: DeclineInvitationDeps,
  input: DeclineInvitationInput,
): Promise<InvitationDto> {
  const invitation = await deps.repository.findById(input.invitationId);
  if (!invitation) {
    throw new NotFoundException('Invitation not found');
  }
  if (invitation.email !== input.callerEmail.toLowerCase()) {
    throw new ForbiddenException('This invitation is not for your account');
  }
  if (invitation.status !== 'PENDING') {
    throw new ConflictException(
      `Invitation is no longer pending (status: ${invitation.status})`,
    );
  }
  const updated = await deps.repository.updateStatus(
    input.invitationId,
    'DECLINED',
  );
  return toInvitationDto({ ...updated, workspace: invitation.workspace });
}
