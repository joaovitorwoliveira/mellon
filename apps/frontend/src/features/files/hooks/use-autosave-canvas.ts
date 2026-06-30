import { useEffect, useRef, useState } from 'react';
import type { AppState, BinaryFiles } from '@excalidraw/excalidraw/types';
import type { OrderedExcalidrawElement } from '@excalidraw/excalidraw/element/types';
import type { JsonValue } from '@mellon/shared';

import { useUpdateFileContent } from '@/features/tree/hooks/use-tree';

import {
  canvasContentFromJson,
  canvasContentPayload,
  canvasDirtyKey,
} from '../utils/canvas-content';
import { useDebouncedCallback } from './use-debounced-callback';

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

  useEffect(() => {
    if (dirty) return;
    const parsed = canvasContentFromJson(content);
    lastSavedKeyRef.current = canvasDirtyKey(
      parsed.elements as unknown as readonly OrderedExcalidrawElement[],
      parsed.files as unknown as BinaryFiles,
    );
    setDirty(false);
  }, [fileId, contentKey, dirty, content]);

  const flushSave = useDebouncedCallback((payload: JsonValue, dirtyKey: string) => {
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
  }, AUTOSAVE_DELAY_MS);

  const onChange = (
    elements: readonly OrderedExcalidrawElement[],
    appState: AppState,
    files: BinaryFiles,
  ) => {
    const dirtyKey = canvasDirtyKey(elements, files);
    if (dirtyKey === lastSavedKeyRef.current) return;

    setDirty(true);
    flushSave(canvasContentPayload(elements, appState, files), dirtyKey);
  };

  return {
    onChange,
    isSaving: updateContent.isPending,
    isDirty: dirty,
  };
}
