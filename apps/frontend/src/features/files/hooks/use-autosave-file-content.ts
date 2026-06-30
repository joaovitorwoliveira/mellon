import { useCallback, useEffect, useRef, useState } from 'react';
import type { JsonValue } from '@mellon/shared';

import { forceSaveRegistry } from '@/common/lib/force-save';
import { useUpdateFileContent } from '@/features/tree/hooks/use-tree';

import { useDebouncedCallback } from './use-debounced-callback';

const AUTOSAVE_DELAY_MS = 500;

type UseAutosaveFileContentOptions = {
  fileId: string;
  content: JsonValue;
  read: (content: JsonValue) => string;
  build: (value: string) => JsonValue;
};

export function useAutosaveFileContent({
  fileId,
  content,
  read,
  build,
}: UseAutosaveFileContentOptions) {
  const updateContent = useUpdateFileContent();
  const contentKey = JSON.stringify(content);
  const [value, setValue] = useState(() => read(content));
  const [dirty, setDirty] = useState(false);
  const lastSavedRef = useRef(read(content));
  const valueRef = useRef(value);
  valueRef.current = value;

  useEffect(() => {
    const next = read(content);
    if (dirty) return;
    lastSavedRef.current = next;
    setValue(next);
    setDirty(false);
  }, [fileId, contentKey, dirty, read, content]);

  const persist = useCallback(
    (next: string) => {
      if (next === lastSavedRef.current) {
        setDirty(false);
        return;
      }

      updateContent.mutate(
        { id: fileId, content: build(next) },
        {
          onSuccess: () => {
            lastSavedRef.current = next;
            setDirty(false);
          },
        },
      );
    },
    [build, fileId, updateContent],
  );

  const flushSave = useDebouncedCallback((next: string) => {
    persist(next);
  }, AUTOSAVE_DELAY_MS);

  const saveNow = useCallback(() => {
    flushSave.flush();
    const next = valueRef.current;
    if (next === lastSavedRef.current) return;
    flushSave.cancel();
    persist(next);
  }, [flushSave, persist]);

  useEffect(() => forceSaveRegistry.register(saveNow), [saveNow]);

  const onChange = (next: string) => {
    setValue(next);
    setDirty(next !== lastSavedRef.current);
    flushSave(next);
  };

  return {
    value,
    onChange,
    isSaving: updateContent.isPending,
    isDirty: dirty,
    saveError: updateContent.error,
    saveNow,
  };
}
