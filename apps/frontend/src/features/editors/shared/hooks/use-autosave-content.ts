import { useCallback, useEffect, useRef, useState } from 'react';
import type { FileContentConflict, JsonValue } from '@mellon/shared';

import { dirtyRegistry } from '@/common/utils/dirty-registry';
import { forceSaveRegistry } from '@/common/utils/force-save';
import { FileConflictError } from '@/features/explorer/utils/file-conflict-error';
import { useUpdateFileContent } from '@/features/explorer/hooks/use-tree';

import { useDebouncedCallback } from './use-debounced-callback';

const AUTOSAVE_DELAY_MS = 500;

type UseAutosaveContentOptions = {
  fileId: string;
  content: JsonValue;
  contentVersion: number;
  read: (content: JsonValue) => string;
  build: (value: string) => JsonValue;
};

export function useAutosaveContent({
  fileId,
  content,
  contentVersion,
  read,
  build,
}: UseAutosaveContentOptions) {
  const updateContent = useUpdateFileContent();
  const contentKey = JSON.stringify(content);
  const [value, setValue] = useState(() => read(content));
  const [dirty, setDirty] = useState(false);
  const [conflict, setConflict] = useState<FileContentConflict | null>(null);
  const lastSavedRef = useRef(read(content));
  const valueRef = useRef(value);
  const contentVersionRef = useRef(contentVersion);
  valueRef.current = value;
  contentVersionRef.current = contentVersion;

  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  useEffect(
    () => dirtyRegistry.register(fileId, () => dirtyRef.current),
    [fileId],
  );

  useEffect(() => {
    const next = read(content);
    if (dirty) return;
    lastSavedRef.current = next;
    setValue(next);
    setDirty(false);
    setConflict(null);
  }, [fileId, contentKey, dirty, read, content]);

  const persist = useCallback(
    (next: string, expectedContentVersion: number) => {
      if (next === lastSavedRef.current) {
        setDirty(false);
        return;
      }

      updateContent.mutate(
        { id: fileId, content: build(next), expectedContentVersion },
        {
          onSuccess: () => {
            lastSavedRef.current = next;
            setDirty(false);
            setConflict(null);
          },
          onError: (error) => {
            if (error instanceof FileConflictError) {
              setConflict(error.conflict);
            }
          },
        },
      );
    },
    [build, fileId, updateContent],
  );

  const flushSave = useDebouncedCallback((next: string) => {
    persist(next, contentVersionRef.current);
  }, AUTOSAVE_DELAY_MS);

  const saveNow = useCallback(() => {
    flushSave.flush();
    const next = valueRef.current;
    if (next === lastSavedRef.current) return;
    flushSave.cancel();
    persist(next, contentVersionRef.current);
  }, [flushSave, persist]);

  useEffect(() => forceSaveRegistry.register(saveNow), [saveNow]);

  const onChange = (next: string) => {
    setValue(next);
    setDirty(next !== lastSavedRef.current);
    flushSave(next);
  };

  const resolveConflict = useCallback(
    (action: 'reload' | 'keepMine') => {
      if (!conflict) return;

      if (action === 'reload') {
        const next = read(conflict.content);
        lastSavedRef.current = next;
        setValue(next);
        setDirty(false);
        setConflict(null);
        contentVersionRef.current = conflict.contentVersion;
        return;
      }

      const local = valueRef.current;
      updateContent.mutate(
        {
          id: fileId,
          content: build(local),
          expectedContentVersion: conflict.contentVersion,
        },
        {
          onSuccess: () => {
            lastSavedRef.current = local;
            setDirty(false);
            setConflict(null);
          },
          onError: (error) => {
            if (error instanceof FileConflictError) {
              setConflict(error.conflict);
            }
          },
        },
      );
    },
    [build, conflict, fileId, read, updateContent],
  );

  return {
    value,
    onChange,
    isSaving: updateContent.isPending,
    isDirty: dirty,
    saveError: updateContent.error,
    conflict,
    resolveConflict,
    saveNow,
  };
}
