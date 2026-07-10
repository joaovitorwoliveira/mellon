import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import type { FilePresenceUpdate, UserEvent, WorkspaceEvent } from '@mellon/shared';

import { useTranslation } from '@/common/i18n';
import { toast } from '@/common/store/toast.store';
import { MY_INVITATIONS_KEY } from '@/features/workspaces/hooks/use-workspaces';
import { useActiveWorkspace } from '@/features/workspaces/store/active-workspace.store';

import { getRealtimeSocket } from '../api/realtime-client';
import { usePresenceStore } from '../store/presence.store';
import { applyWorkspaceEvent } from '../utils/apply-workspace-event';
import { useRealtimeConnection } from './use-realtime-connection';
import { useSocketConnected } from './use-socket-connected';

export function useWorkspaceEvents(): void {
  const qc = useQueryClient();
  const { activeWorkspaceId } = useActiveWorkspace();
  const connected = useRealtimeConnection();

  useEffect(() => {
    const socket = getRealtimeSocket();
    if (!socket || !connected || !activeWorkspaceId) return;

    const onEvent = (event: WorkspaceEvent) => {
      if (event.workspaceId !== activeWorkspaceId) return;
      applyWorkspaceEvent(event, qc, activeWorkspaceId);
    };

    socket.on('workspace:event', onEvent);
    return () => {
      socket.off('workspace:event', onEvent);
    };
  }, [connected, activeWorkspaceId, qc]);
}

export function useUserEvents(): void {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const socketConnected = useSocketConnected();

  useEffect(() => {
    const socket = getRealtimeSocket();
    if (!socket || !socketConnected) return;

    const onUserEvent = (event: UserEvent) => {
      void qc.invalidateQueries({ queryKey: MY_INVITATIONS_KEY });
      if (event.type === 'invitation.created') {
        toast.success(t('workspaces.invitationReceived', { name: event.workspaceName }));
      }
    };

    socket.on('user:event', onUserEvent);
    return () => {
      socket.off('user:event', onUserEvent);
    };
  }, [socketConnected, qc, t]);
}

export function usePresenceUpdates(): void {
  const { activeWorkspaceId } = useActiveWorkspace();
  const setViewers = usePresenceStore((s) => s.setViewers);
  const connected = useRealtimeConnection();

  useEffect(() => {
    const socket = getRealtimeSocket();
    if (!socket || !connected || !activeWorkspaceId) return;

    const onPresence = (update: FilePresenceUpdate) => {
      if (update.workspaceId !== activeWorkspaceId) return;
      setViewers(update.fileId, update.viewers);
    };

    socket.on('presence:update', onPresence);
    return () => {
      socket.off('presence:update', onPresence);
    };
  }, [connected, activeWorkspaceId, setViewers]);
}
