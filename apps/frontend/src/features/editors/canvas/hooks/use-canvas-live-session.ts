import type { OrderedExcalidrawElement } from '@excalidraw/excalidraw/element/types';
import type { AppState, BinaryFiles } from '@excalidraw/excalidraw/types';
import { useCallback, useEffect, useRef, useState } from 'react';

import type {
  CanvasAwarenessPayload,
  CanvasElementLike,
  CanvasFileRef,
  CanvasFileRefWithUrl,
  CanvasSessionError,
  CanvasStatePayload,
  CanvasUpdatePayload,
  JsonValue,
} from '@mellon/shared';

import { useTranslation } from '@/common/i18n';
import { toast } from '@/common/store/toast.store';
import {
  commitCanvasSession,
  emitCanvasAwareness,
  joinCanvasSession,
  leaveCanvasSession,
} from '@/features/realtime/api/canvas-session-client';
import { getRealtimeSocket } from '@/features/realtime/api/realtime-client';
import { useRealtimeConnection } from '@/features/realtime/hooks/use-realtime-connection';
import { liveCanvasSessionRegistry } from '@/features/realtime/utils/live-canvas-session-registry';

import { canvasContentFromJson, canvasDirtyKey } from '../utils/canvas-content';

const AWARENESS_THROTTLE_MS = 80;
const COMMIT_DEBOUNCE_MS = 350;

type UseCanvasLiveSessionOptions = {
  fileId: string;
  content: JsonValue;
  contentVersion: number;
  getResolvedFileRefs: () => Record<string, CanvasFileRef>;
  enabled?: boolean;
  canEdit?: boolean;
};

type SessionScene = {
  elements: CanvasElementLike[];
  files: Record<string, CanvasFileRef>;
  hydratedFiles: Record<string, CanvasFileRefWithUrl>;
};

function stripFileUrls(files: CanvasStatePayload['files']): Record<string, CanvasFileRef> {
  return Object.fromEntries(
    Object.entries(files).map(([id, ref]) => [
      id,
      { id: ref.id, mimeType: ref.mimeType, key: ref.key },
    ]),
  );
}

function keepHydratedFiles(
  files: CanvasStatePayload['files'],
): Record<string, CanvasFileRefWithUrl> {
  return Object.fromEntries(
    Object.entries(files).flatMap(([id, ref]) => {
      if (!('url' in ref) || typeof ref.url !== 'string') return [];
      return [[id, { id: ref.id, mimeType: ref.mimeType, key: ref.key, url: ref.url }]];
    }),
  );
}

export function useCanvasLiveSession({
  fileId,
  content,
  contentVersion,
  getResolvedFileRefs,
  enabled = true,
  canEdit = true,
}: UseCanvasLiveSessionOptions) {
  const { t } = useTranslation();
  const connected = useRealtimeConnection();
  const [scene, setScene] = useState<SessionScene>(() => {
    const parsed = canvasContentFromJson(content);
    return {
      elements: parsed.elements as unknown as CanvasElementLike[],
      files: parsed.files,
      hydratedFiles: {},
    };
  });
  const [sessionReady, setSessionReady] = useState(false);
  const [peers, setPeers] = useState<Map<string, CanvasAwarenessPayload>>(new Map());
  const [syncing, setSyncing] = useState(false);

  const contentVersionRef = useRef(contentVersion);
  contentVersionRef.current = contentVersion;
  const getResolvedFileRefsRef = useRef(getResolvedFileRefs);
  getResolvedFileRefsRef.current = getResolvedFileRefs;
  const acceptingEditsRef = useRef(false);
  const sessionHasElementsRef = useRef(scene.elements.some((element) => !element.isDeleted));
  const localDirtyKeyRef = useRef(
    canvasDirtyKey(scene.elements as unknown as readonly OrderedExcalidrawElement[], scene.files),
  );
  const pendingCommitRef = useRef(false);
  const pendingDirtyKeyRef = useRef<string | null>(null);
  const lastAwarenessAtRef = useRef(0);
  const commitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const emitCommitRef = useRef<() => void>(() => {});
  const latestLocalRef = useRef<{
    elements: readonly OrderedExcalidrawElement[];
    appState: AppState;
    files: BinaryFiles;
  } | null>(null);

  useEffect(() => liveCanvasSessionRegistry.register(fileId), [fileId]);

  useEffect(() => {
    if (!enabled || !connected) {
      setSessionReady(false);
      return;
    }

    const socket = getRealtimeSocket();
    if (!socket) return;

    setSessionReady(false);
    acceptingEditsRef.current = false;
    joinCanvasSession(fileId);

    const onState = (payload: CanvasStatePayload) => {
      if (payload.fileId !== fileId) return;
      const files = stripFileUrls(payload.files);
      setScene({
        elements: payload.elements,
        files,
        hydratedFiles: keepHydratedFiles(payload.files),
      });
      localDirtyKeyRef.current = canvasDirtyKey(
        payload.elements as unknown as readonly OrderedExcalidrawElement[],
        files,
      );
      sessionHasElementsRef.current = payload.elements.some((element) => !element.isDeleted);
      contentVersionRef.current = payload.contentVersion;
      setSessionReady(true);
      setSyncing(false);
      window.setTimeout(() => {
        acceptingEditsRef.current = true;
      }, 0);
    };

    const onUpdate = (payload: CanvasUpdatePayload) => {
      if (payload.fileId !== fileId) return;
      const files = stripFileUrls(payload.files);
      setScene({
        elements: payload.elements,
        files,
        hydratedFiles: keepHydratedFiles(payload.files),
      });
      localDirtyKeyRef.current = canvasDirtyKey(
        payload.elements as unknown as readonly OrderedExcalidrawElement[],
        files,
      );
      sessionHasElementsRef.current = payload.elements.some((element) => !element.isDeleted);
      pendingDirtyKeyRef.current = null;
      setSyncing(false);
      pendingCommitRef.current = false;

      const latest = latestLocalRef.current;
      if (latest) {
        const localKey = canvasDirtyKey(latest.elements, getResolvedFileRefsRef.current());
        if (localKey !== localDirtyKeyRef.current) {
          setSyncing(true);
          if (commitTimerRef.current) clearTimeout(commitTimerRef.current);
          commitTimerRef.current = setTimeout(() => {
            emitCommitRef.current();
          }, COMMIT_DEBOUNCE_MS);
        }
      }
    };

    const onAwareness = (payload: CanvasAwarenessPayload) => {
      if (payload.fileId !== fileId) return;
      setPeers((prev) => {
        const next = new Map(prev);
        if (payload.pointer == null) next.delete(payload.userId);
        else next.set(payload.userId, payload);
        return next;
      });
    };

    const onError = (payload: CanvasSessionError) => {
      if (payload.fileId && payload.fileId !== fileId) return;
      pendingCommitRef.current = false;
      pendingDirtyKeyRef.current = null;
      setSyncing(false);
      if (payload.code === 'no_session') {
        setSessionReady(false);
        joinCanvasSession(fileId);
        return;
      }
      if (payload.code === 'internal') {
        toast.error(t('editors.canvas.sessionError'));
      }
    };

    socket.on('canvas:state', onState);
    socket.on('canvas:update', onUpdate);
    socket.on('canvas:awareness', onAwareness);
    socket.on('canvas:error', onError);

    return () => {
      if (commitTimerRef.current) clearTimeout(commitTimerRef.current);
      socket.off('canvas:state', onState);
      socket.off('canvas:update', onUpdate);
      socket.off('canvas:awareness', onAwareness);
      socket.off('canvas:error', onError);
      leaveCanvasSession(fileId);
      acceptingEditsRef.current = false;
      setSessionReady(false);
      setPeers(new Map());
    };
  }, [connected, enabled, fileId, t]);

  const emitCommit = useCallback(() => {
    if (!canEdit || !sessionReady) return;
    const latest = latestLocalRef.current;
    if (!latest) return;
    const fileRefs = getResolvedFileRefsRef.current();
    const dirtyKey = canvasDirtyKey(latest.elements, fileRefs);
    if (dirtyKey === localDirtyKeyRef.current || dirtyKey === pendingDirtyKeyRef.current) return;

    pendingCommitRef.current = true;
    pendingDirtyKeyRef.current = dirtyKey;
    setSyncing(true);
    commitCanvasSession({
      fileId,
      elements: latest.elements as unknown as CanvasElementLike[],
      files: fileRefs,
    });
  }, [canEdit, fileId, sessionReady]);
  emitCommitRef.current = emitCommit;

  const scheduleCommit = useCallback(() => {
    if (commitTimerRef.current) clearTimeout(commitTimerRef.current);
    commitTimerRef.current = setTimeout(() => {
      emitCommit();
    }, COMMIT_DEBOUNCE_MS);
  }, [emitCommit]);

  const onChange = useCallback(
    (elements: readonly OrderedExcalidrawElement[], appState: AppState, files: BinaryFiles) => {
      latestLocalRef.current = { elements, appState, files };
      if (!canEdit || !sessionReady || !acceptingEditsRef.current) return;
      if (
        elements.filter((element) => !element.isDeleted).length === 0 &&
        sessionHasElementsRef.current
      ) {
        return;
      }
      const fileRefs = getResolvedFileRefsRef.current();
      const dirtyKey = canvasDirtyKey(elements, fileRefs);
      if (dirtyKey !== localDirtyKeyRef.current) {
        setSyncing(true);
        scheduleCommit();
      }
    },
    [canEdit, scheduleCommit, sessionReady],
  );

  const onPointerUp = useCallback(() => {
    if (commitTimerRef.current) clearTimeout(commitTimerRef.current);
    emitCommit();
  }, [emitCommit]);

  const queueCommit = useCallback(() => {
    if (commitTimerRef.current) clearTimeout(commitTimerRef.current);
    emitCommit();
  }, [emitCommit]);

  const onPointerUpdate = useCallback(
    (payload: {
      pointer: { x: number; y: number; tool: 'pointer' | 'laser' };
      button: 'down' | 'up';
      pointersMap: Map<number, { x: number; y: number }>;
    }) => {
      if (!sessionReady) return;
      const now = Date.now();
      if (now - lastAwarenessAtRef.current < AWARENESS_THROTTLE_MS) return;
      lastAwarenessAtRef.current = now;
      emitCanvasAwareness({
        fileId,
        pointer: { x: payload.pointer.x, y: payload.pointer.y },
      });
    },
    [fileId, sessionReady],
  );

  return {
    scene,
    sessionReady,
    peers: [...peers.values()],
    onChange,
    onPointerUp,
    onPointerUpdate,
    queueCommit,
    isSyncing: syncing || pendingCommitRef.current,
  };
}
