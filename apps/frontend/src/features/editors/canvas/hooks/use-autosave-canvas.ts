import { useCallback, useEffect, useRef, useState } from 'react';
import type { AppState, BinaryFiles } from '@excalidraw/excalidraw/types';
import type { OrderedExcalidrawElement } from '@excalidraw/excalidraw/element/types';
import type { CanvasFileRef, JsonValue } from '@mellon/shared';

import { forceSaveRegistry } from '@/common/utils/force-save';
import { useUpdateFileContent } from '@/features/explorer/hooks/use-tree';

import {
  canvasContentFromJson,
  canvasContentPayload,
  canvasDirtyKey,
  canvasPersistedSnapshotKey,
} from '../utils/canvas-content';
import { useDebouncedCallback } from '../../shared/hooks/use-debounced-callback';

const AUTOSAVE_DELAY_MS = 500;

type UseAutosaveCanvasOptions = {
  fileId: string;
  content: JsonValue;
  onSaved?: () => void;
  getResolvedFileRefs: () => Record<string, CanvasFileRef>;
};

export function useAutosaveCanvas({
  fileId,
  content,
  onSaved,
  getResolvedFileRefs,
}: UseAutosaveCanvasOptions) {
  const updateContent = useUpdateFileContent();
  const persistedSnapshotKey = canvasPersistedSnapshotKey(content);
  const [dirty, setDirty] = useState(false);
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
  getResolvedFileRefsRef.current = getResolvedFileRefs;

  useEffect(() => {
    if (dirty) return;
    const parsed = canvasContentFromJson(content);
    lastSavedKeyRef.current = canvasDirtyKey(
      parsed.elements as unknown as readonly OrderedExcalidrawElement[],
      parsed.files,
    );
    setDirty(false);
  }, [fileId, persistedSnapshotKey, dirty, content]);

  const persist = useCallback(
    (payload: JsonValue, dirtyKey: string) => {
      updateContent.mutate(
        { id: fileId, content: payload },
        {
          onSuccess: () => {
            lastSavedKeyRef.current = dirtyKey;
            setDirty(false);
            onSaved?.();
          },
        },
      );
    },
    [fileId, onSaved, updateContent],
  );

  const flushSave = useDebouncedCallback((payload: JsonValue, dirtyKey: string) => {
    persist(payload, dirtyKey);
  }, AUTOSAVE_DELAY_MS);

  const saveNow = useCallback(() => {
    flushSave.flush();
    const latest = latestRef.current;
    if (!latest || latest.dirtyKey === lastSavedKeyRef.current) return;
    flushSave.cancel();
    persist(latest.payload, latest.dirtyKey);
  }, [flushSave, persist]);

  useEffect(() => forceSaveRegistry.register(saveNow), [saveNow]);

  const queueSave = useCallback(() => {
    const latest = latestRef.current;
    if (!latest || latest.dirtyKey === lastSavedKeyRef.current) return;
    setDirty(true);
    flushSave(latest.payload, latest.dirtyKey);
  }, [flushSave]);

  const onChange = useCallback(
    (
      elements: readonly OrderedExcalidrawElement[],
      appState: AppState,
      _files: BinaryFiles,
    ) => {
      const fileRefs = getResolvedFileRefsRef.current();
      const dirtyKey = canvasDirtyKey(elements, fileRefs);
      const payload = canvasContentPayload(elements, appState, fileRefs);
      latestRef.current = { payload, dirtyKey };

      if (dirtyKey === lastSavedKeyRef.current) return;

      setDirty(true);
      flushSave(payload, dirtyKey);
    },
    [flushSave],
  );

  return {
    onChange,
    queueSave,
    isSaving: updateContent.isPending,
    isDirty: dirty,
    saveError: updateContent.error,
    saveNow,
  };
}
