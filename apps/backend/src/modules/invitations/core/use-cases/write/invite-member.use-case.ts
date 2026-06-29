import { ConflictException } from '@nestjs/common';
import type { InvitationDto } from '@mellon/shared';
import type { InvitationRepositoryContract } from '../../../types';
import { toInvitationDtoPlain } from '../../helpers/to-invitation-dto.helper';

export type InviteMemberDeps = {
  repository: Pick<
    InvitationRepositoryContract,
    | 'findPendingByWorkspaceAndEmail'
    | 'findUserByEmail'
    | 'findMembership'
    | 'create'
  >;
  getWorkspaceName: (workspaceId: string) => Promise<string>;
};

export type InviteMemberInput = {
  workspaceId: string;
  email: string;
  invitedById: string;
};

export async function inviteMemberUseCase(
  deps: InviteMemberDeps,
  input: InviteMemberInput,
): Promise<InvitationDto> {
  const normalizedEmail = input.email.toLowerCase();

  const existing = await deps.repository.findPendingByWorkspaceAndEmail(
    input.workspaceId,
    normalizedEmail,
  );
  if (existing) {
    throw new ConflictException(
      'A pending invitation for this email already exists',
    );
  }

  const user = await deps.repository.findUserByEmail(normalizedEmail);
  if (user) {
    const membership = await deps.repository.findMembership(
      input.workspaceId,
      user.id,
    );
    if (membership) {
      throw new ConflictException(
        'This user is already a member of this workspace',
      );
    }
  }

  const invitation = await deps.repository.create({
    workspaceId: input.workspaceId,
    email: normalizedEmail,
    invitedById: input.invitedById,
  });

  const workspaceName = await deps.getWorkspaceName(input.workspaceId);
  return toInvitationDtoPlain(invitation, workspaceName);
}
