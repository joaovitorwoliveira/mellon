import { useActiveWorkspace } from '../store/active-workspace.store';

export function useWorkspaceCanEdit(): boolean {
  const role = useActiveWorkspace((s) => s.activeWorkspace?.role);
  return role !== 'GUEST';
}

export function useWorkspaceRole() {
  return useActiveWorkspace((s) => s.activeWorkspace?.role ?? null);
}
