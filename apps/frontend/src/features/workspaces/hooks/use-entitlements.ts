import { entitlementsForPlan } from '@mellon/shared';

import { useAuth } from '@/features/auth/store/auth.store';
import { useActiveWorkspace } from '@/features/workspaces/store/active-workspace.store';

export function useEntitlements() {
  const user = useAuth((s) => s.user);
  const activeWorkspace = useActiveWorkspace((s) => s.activeWorkspace);

  const personal = entitlementsForPlan(user?.plan ?? 'FREE');
  const workspace = activeWorkspace?.entitlements ?? personal;

  return { personal, workspace };
}
