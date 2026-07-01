import { useEffect, useRef, type ReactNode } from 'react';

import { useAuth } from '@/features/auth/store/auth.store';
import { selectIsAuthenticated } from '@/features/auth/store/auth.store';
import { useActiveWorkspace } from '@/features/workspaces/store/active-workspace.store';

import {
  connectRealtime,
  disconnectRealtime,
  joinWorkspace,
  leaveWorkspace,
} from './api/realtime-client';
import { usePresenceUpdates, useWorkspaceEvents } from './hooks/use-workspace-events';
import { usePresenceStore } from './store/presence.store';

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const isAuthenticated = useAuth(selectIsAuthenticated);
  const token = useAuth((s) => s.token);
  const { activeWorkspaceId } = useActiveWorkspace();
  const prevWorkspaceRef = useRef<string | null>(null);
  const clearPresence = usePresenceStore((s) => s.clear);

  useWorkspaceEvents();
  usePresenceUpdates();

  useEffect(() => {
    if (!isAuthenticated || !token) {
      disconnectRealtime();
      clearPresence();
      return;
    }

    connectRealtime(token);
    return () => {
      disconnectRealtime();
      clearPresence();
    };
  }, [isAuthenticated, token, clearPresence]);

  useEffect(() => {
    const prev = prevWorkspaceRef.current;
    if (prev && prev !== activeWorkspaceId) {
      leaveWorkspace(prev);
    }
    if (activeWorkspaceId) {
      joinWorkspace(activeWorkspaceId);
    }
    prevWorkspaceRef.current = activeWorkspaceId;
    clearPresence();

    return () => {
      if (activeWorkspaceId) leaveWorkspace(activeWorkspaceId);
    };
  }, [activeWorkspaceId, clearPresence]);

  return children;
}
