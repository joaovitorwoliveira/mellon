import { useCallback, useEffect, useRef, useState } from 'react';
import type { AppState, BinaryFiles } from '@excalidraw/excalidraw/types';
import type { OrderedExcalidrawElement } from '@excalidraw/excalidraw/element/types';
import type { JsonValue } from '@mellon/shared';

import { forceSaveRegistry } from '@/common/utils/force-save';
import { useUpdateFileContent } from '@/features/explorer/hooks/use-tree';

import {
  canvasContentFromJson,
  canvasContentPayload,
  canvasDirtyKey,
} from '../utils/canvas-content';
import { useDebouncedCallback } from '../../shared/hooks/use-debounced-callback';

const AUTOSAVE_DELAY_MS = 500;

type UseAutosaveCanvasOptions = {
  fileId: string;
  content: JsonValue;
  onSaved?: () => void;
};

export function useAutosaveCanvas({ fileId, content, onSaved }: UseAutosaveCanvasOptions) {
  const updateContent = useUpdateFileContent();
  const contentKey = JSON.stringify(content);
  const [dirty, setDirty] = useState(false);
  const lastSavedKeyRef = useRef(
    (() => {
      const parsed = canvasContentFromJson(content);
      return canvasDirtyKey(
        parsed.elements as unknown as readonly OrderedExcalidrawElement[],
        parsed.files as unknown as BinaryFiles,
      );
    })(),
  );
  const latestRef = useRef<{ payload: JsonValue; dirtyKey: string } | null>(null);

  useEffect(() => {
    if (dirty) return;
    const parsed = canvasContentFromJson(content);
    lastSavedKeyRef.current = canvasDirtyKey(
      parsed.elements as unknown as readonly OrderedExcalidrawElement[],
      parsed.files as unknown as BinaryFiles,
    );
    setDirty(false);
  }, [fileId, contentKey, dirty, content]);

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

  const onChange = (
    elements: readonly OrderedExcalidrawElement[],
    appState: AppState,
    files: BinaryFiles,
  ) => {
    const dirtyKey = canvasDirtyKey(elements, files);
    const payload = canvasContentPayload(elements, appState, files);
    latestRef.current = { payload, dirtyKey };

    if (dirtyKey === lastSavedKeyRef.current) return;

    setDirty(true);
    flushSave(payload, dirtyKey);
  };

  return {
    onChange,
    isSaving: updateContent.isPending,
    isDirty: dirty,
    saveError: updateContent.error,
    saveNow,
  };
}
