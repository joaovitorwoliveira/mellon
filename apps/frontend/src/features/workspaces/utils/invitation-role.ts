import type { InvitationDto } from '@mellon/shared';

import type { TranslationKey } from '@/common/i18n';

export function invitationRoleLabelKey(invitation: InvitationDto): TranslationKey {
  if (invitation.role === 'GUEST') return 'workspaces.invitation.roleGuest';
  return 'workspaces.invitation.roleMember';
}
