import { BadRequestException, ConflictException } from '@nestjs/common';

import type { InvitationDto, UserEvent, WorkspaceRole } from '@mellon/shared';
import { workspaceInvitation } from '@mellon/shared';

import type { MailMessage } from '../../../../../mail/types';
import type { InvitationRepositoryContract } from '../../../types';
import { toInvitationDtoPlain } from '../../helpers/to-invitation-dto.helper';

export type InviteMemberDeps = {
  repository: Pick<InvitationRepositoryContract, 'findPendingByWorkspaceAndEmail' | 'create'>;
  getWorkspaceName: (workspaceId: string) => Promise<string>;
  findUserIdByEmail: (email: string) => Promise<string | null>;
  findMembership: (workspaceId: string, userId: string) => Promise<{ id: string } | null>;
  sendMail: (message: MailMessage) => Promise<void>;
  notifyUser: (userId: string, event: UserEvent) => void;
  frontendUrl: string;
  logMailFailure: (message: string, error: unknown) => void;
};

export type InviteMemberInput = {
  workspaceId: string;
  email: string;
  invitedById: string;
  role?: WorkspaceRole;
};

export async function inviteMemberUseCase(
  deps: InviteMemberDeps,
  input: InviteMemberInput,
): Promise<InvitationDto> {
  const normalizedEmail = input.email.toLowerCase();
  const role = input.role ?? 'MEMBER';

  if (role === 'OWNER') {
    throw new BadRequestException('Cannot invite users as workspace owner');
  }

  const existing = await deps.repository.findPendingByWorkspaceAndEmail(
    input.workspaceId,
    normalizedEmail,
  );
  if (existing) {
    throw new ConflictException('A pending invitation for this email already exists');
  }

  const userId = await deps.findUserIdByEmail(normalizedEmail);
  if (userId) {
    const membership = await deps.findMembership(input.workspaceId, userId);
    if (membership) {
      throw new ConflictException('This user is already a member of this workspace');
    }
  }

  const invitation = await deps.repository.create({
    workspaceId: input.workspaceId,
    email: normalizedEmail,
    invitedById: input.invitedById,
    role,
  });

  const workspaceName = await deps.getWorkspaceName(input.workspaceId);

  if (userId) {
    deps.notifyUser(userId, { type: 'invitation.created', workspaceName });
  }

  const template = workspaceInvitation({
    workspaceName,
    role,
    link: `${deps.frontendUrl}${userId ? '/login' : '/register'}`,
    recipientHasAccount: userId !== null,
  });
  let emailDelivered = true;
  try {
    await deps.sendMail({
      to: normalizedEmail,
      subject: template.subject,
      html: template.html,
      text: template.text,
    });
  } catch (error) {
    emailDelivered = false;
    deps.logMailFailure(`Failed to send invitation email to ${normalizedEmail}`, error);
  }

  return { ...toInvitationDtoPlain(invitation, workspaceName), emailDelivered };
}
