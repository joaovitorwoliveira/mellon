import type { InvitationDto } from '@mellon/shared';

export function invitationRoleLabel(invitation: InvitationDto): string {
  if (invitation.role === 'GUEST') return 'Invited to join as guest (read-only)';
  return 'Invited to join as member';
}
