import { create } from 'zustand';

import type { WorkspaceDto } from '@mellon/shared';

import {
  clearActiveWorkspaceId,
  getActiveWorkspaceId,
  setActiveWorkspaceId,
} from '@/features/workspaces/utils/active-workspace-persistence';

type ActiveWorkspaceState = {
  activeWorkspaceId: string | null;
  activeWorkspace: WorkspaceDto | null;
  setActiveWorkspace: (workspace: WorkspaceDto) => void;
  clearActiveWorkspace: () => void;
};

export const useActiveWorkspace = create<ActiveWorkspaceState>()((set) => ({
  activeWorkspaceId: getActiveWorkspaceId(),
  activeWorkspace: null,
  setActiveWorkspace: (workspace) => {
    setActiveWorkspaceId(workspace.id);
    set({ activeWorkspaceId: workspace.id, activeWorkspace: workspace });
  },
  clearActiveWorkspace: () => {
    clearActiveWorkspaceId();
    set({ activeWorkspaceId: null, activeWorkspace: null });
  },
}));
