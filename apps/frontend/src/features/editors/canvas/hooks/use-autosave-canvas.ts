import type { OrderedExcalidrawElement } from '@excalidraw/excalidraw/element/types';
import type { AppState, BinaryFiles } from '@excalidraw/excalidraw/types';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { CanvasFileRef, FileContentConflict, JsonValue } from '@mellon/shared';

import { dirtyRegistry } from '@/common/utils/dirty-registry';
import { forceSaveRegistry } from '@/common/utils/force-save';
import { useUpdateFileContent } from '@/features/explorer/hooks/use-tree';
import { FileConflictError } from '@/features/explorer/utils/file-conflict-error';

import { useDebouncedCallback } from '../../shared/hooks/use-debounced-callback';
import {
  canvasContentFromJson,
  canvasContentPayload,
  canvasDirtyKey,
  canvasPersistedSnapshotKey,
} from '../utils/canvas-content';

const AUTOSAVE_DELAY_MS = 500;

type UseAutosaveCanvasOptions = {
  fileId: string;
  content: JsonValue;
  contentVersion: number;
  onSaved?: () => void;
  getResolvedFileRefs: () => Record<string, CanvasFileRef>;
  enabled?: boolean;
};

export function useAutosaveCanvas({
  fileId,
  content,
  contentVersion,
  onSaved,
  getResolvedFileRefs,
  enabled = true,
}: UseAutosaveCanvasOptions) {
  const updateContent = useUpdateFileContent();
  const persistedSnapshotKey = canvasPersistedSnapshotKey(content);
  const [dirty, setDirty] = useState(false);
  const [conflict, setConflict] = useState<FileContentConflict | null>(null);
  const lastSavedKeyRef = useRef(
    (() => {
      const parsed = canvasContentFromJson(content);
      return canvasDirtyKey(
        parsed.elements as unknown as readonly OrderedExcalidrawElement[],
        parsed.files,
      );
    })(),
  );
  const latestRef = useRef<{ payload: JsonValue; dirtyKey: string } | null>(null);
  const getResolvedFileRefsRef = useRef(getResolvedFileRefs);
  const contentVersionRef = useRef(contentVersion);
  getResolvedFileRefsRef.current = getResolvedFileRefs;
  contentVersionRef.current = contentVersion;

  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  useEffect(
    () => (enabled ? dirtyRegistry.register(fileId, () => dirtyRef.current) : undefined),
    [enabled, fileId],
  );

  useEffect(() => {
    if (dirty) return;
    const parsed = canvasContentFromJson(content);
    lastSavedKeyRef.current = canvasDirtyKey(
      parsed.elements as unknown as readonly OrderedExcalidrawElement[],
      parsed.files,
    );
    setDirty(false);
    setConflict(null);
  }, [fileId, persistedSnapshotKey, dirty, content]);

  const inFlightRef = useRef(false);
  const persistRef = useRef<
    (payload: JsonValue, dirtyKey: string, expectedContentVersion: number) => void
  >(() => {});

  const persist = useCallback(
    (payload: JsonValue, dirtyKey: string, expectedContentVersion: number) => {
      if (!enabled) return;
      if (dirtyKey === lastSavedKeyRef.current) {
        setDirty(false);
        return;
      }
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      updateContent.mutate(
        { id: fileId, content: payload, expectedContentVersion },
        {
          onSuccess: (file) => {
            inFlightRef.current = false;
            lastSavedKeyRef.current = dirtyKey;
            contentVersionRef.current = file.contentVersion;
            setConflict(null);
            const latest = latestRef.current;
            if (latest && latest.dirtyKey !== dirtyKey) {
              persistRef.current(latest.payload, latest.dirtyKey, file.contentVersion);
              return;
            }
            setDirty(false);
            onSaved?.();
          },
          onError: (error) => {
            inFlightRef.current = false;
            if (error instanceof FileConflictError) {
              setConflict(error.conflict);
            }
          },
        },
      );
    },
    [enabled, fileId, onSaved, updateContent],
  );
  persistRef.current = persist;

  const flushSave = useDebouncedCallback((payload: JsonValue, dirtyKey: string) => {
    persist(payload, dirtyKey, contentVersionRef.current);
  }, AUTOSAVE_DELAY_MS);

  const saveNow = useCallback(() => {
    flushSave.cancel();
    const latest = latestRef.current;
    if (!latest) return;
    persist(latest.payload, latest.dirtyKey, contentVersionRef.current);
  }, [flushSave, persist]);

  useEffect(() => (enabled ? forceSaveRegistry.register(saveNow) : undefined), [enabled, saveNow]);

  const queueSave = useCallback(() => {
    if (!enabled) return;
    const latest = latestRef.current;
    if (!latest || latest.dirtyKey === lastSavedKeyRef.current) return;
    setDirty(true);
    flushSave(latest.payload, latest.dirtyKey);
  }, [enabled, flushSave]);

  const onChange = useCallback(
    (elements: readonly OrderedExcalidrawElement[], appState: AppState, _files: BinaryFiles) => {
      if (!enabled) return;
      const fileRefs = getResolvedFileRefsRef.current();
      const dirtyKey = canvasDirtyKey(elements, fileRefs);
      const payload = canvasContentPayload(elements, appState, fileRefs);
      latestRef.current = { payload, dirtyKey };

      if (dirtyKey === lastSavedKeyRef.current) return;

      setDirty(true);
      flushSave(payload, dirtyKey);
    },
    [enabled, flushSave],
  );

  const resolveConflict = useCallback(
    (action: 'reload' | 'keepMine', applyRemote: (content: JsonValue) => void) => {
      if (!conflict) return;

      if (action === 'reload') {
        const parsed = canvasContentFromJson(conflict.content);
        const dirtyKey = canvasDirtyKey(
          parsed.elements as unknown as readonly OrderedExcalidrawElement[],
          parsed.files,
        );
        lastSavedKeyRef.current = dirtyKey;
        setDirty(false);
        setConflict(null);
        contentVersionRef.current = conflict.contentVersion;
        applyRemote(conflict.content);
        return;
      }

      const latest = latestRef.current;
      if (!latest) return;

      inFlightRef.current = true;
      updateContent.mutate(
        {
          id: fileId,
          content: latest.payload,
          expectedContentVersion: conflict.contentVersion,
        },
        {
          onSuccess: (file) => {
            inFlightRef.current = false;
            lastSavedKeyRef.current = latest.dirtyKey;
            contentVersionRef.current = file.contentVersion;
            setDirty(false);
            setConflict(null);
          },
          onError: (error) => {
            inFlightRef.current = false;
            if (error instanceof FileConflictError) {
              setConflict(error.conflict);
            }
          },
        },
      );
    },
    [conflict, fileId, updateContent],
  );

  return {
    onChange,
    queueSave,
    isSaving: updateContent.isPending,
    isDirty: dirty,
    saveError: updateContent.error,
    conflict,
    resolveConflict,
    saveNow,
  };
}
