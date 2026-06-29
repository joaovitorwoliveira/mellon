import { useEffect, useRef, useState } from 'react';
import type { JsonValue } from '@mellon/shared';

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

  useEffect(() => {
    const next = read(content);
    if (dirty) return;
    lastSavedRef.current = next;
    setValue(next);
    setDirty(false);
  }, [fileId, contentKey, dirty, read, content]);

  const flushSave = useDebouncedCallback((next: string) => {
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
  }, AUTOSAVE_DELAY_MS);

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
  };
}
