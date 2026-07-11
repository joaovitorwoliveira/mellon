import type { WorkspaceRole } from '@mellon/shared';

import type { TranslationKey } from '@/common/i18n';

export function workspaceRoleLabelKey(role: WorkspaceRole): TranslationKey {
  switch (role) {
    case 'OWNER':
      return 'workspaces.role.owner';
    case 'MEMBER':
      return 'workspaces.role.member';
    case 'GUEST':
      return 'workspaces.role.guest';
  }
}
