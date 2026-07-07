import type { WorkspaceRole } from '@mellon/shared';

export function workspaceRoleLabel(role: WorkspaceRole): string {
  switch (role) {
    case 'OWNER':
      return 'Owner';
    case 'MEMBER':
      return 'Member';
    case 'GUEST':
      return 'Guest';
  }
}
