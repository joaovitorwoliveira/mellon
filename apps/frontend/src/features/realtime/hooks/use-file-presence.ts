import { useEffect, useMemo, useRef } from 'react';

import type { FilePresenceEntry, FilePresenceMode } from '@mellon/shared';

import { useAuth } from '@/features/auth/store/auth.store';

import { enterFile, leaveFile } from '../api/realtime-client';
import { EMPTY_VIEWERS, usePresenceStore } from '../store/presence.store';

export function useFilePresenceEmitter(
  fileId: string | null,
  mode: FilePresenceMode = 'viewing',
): void {
  const modeRef = useRef(mode);
  modeRef.current = mode;

  useEffect(() => {
    if (!fileId) return;
    enterFile(fileId, modeRef.current);
    return () => leaveFile(fileId);
  }, [fileId]);

  useEffect(() => {
    if (!fileId) return;
    enterFile(fileId, mode);
  }, [fileId, mode]);
}

export function useFilePresence(fileId: string | null): FilePresenceEntry[] {
  const userId = useAuth((s) => s.user?.id);
  const viewers = usePresenceStore((s) => (fileId ? s.byFileId.get(fileId) : undefined));

  return useMemo(() => {
    const list = viewers ?? EMPTY_VIEWERS;
    return list.filter((viewer) => viewer.userId !== userId);
  }, [viewers, userId]);
}
