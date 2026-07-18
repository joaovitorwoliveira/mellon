import { useCallback, useEffect, useRef, useState } from 'react';

import type { FileContentConflict, JsonValue } from '@mellon/shared';

import { dirtyRegistry } from '@/common/utils/dirty-registry';
import { editorDraftCache } from '@/common/utils/editor-draft-cache';
import { forceSaveRegistry } from '@/common/utils/force-save';
import { useUpdateFileContent } from '@/features/explorer/hooks/use-tree';
import { FileConflictError } from '@/features/explorer/utils/file-conflict-error';

import { useDebouncedCallback } from './use-debounced-callback';

const AUTOSAVE_DELAY_MS = 500;

type UseAutosaveContentOptions = {
  fileId: string;
  content: JsonValue;
  contentVersion: number;
  read: (content: JsonValue) => string;
  build: (value: string) => JsonValue;
  enabled?: boolean;
};

export function useAutosaveContent({
  fileId,
  content,
  contentVersion,
  read,
  build,
  enabled = true,
}: UseAutosaveContentOptions) {
  const updateContent = useUpdateFileContent();
  const contentKey = JSON.stringify(content);
  const savedInitial = read(content);
  const draft = editorDraftCache.get(fileId);
  const initialValue = draft && draft.savedValue === savedInitial ? draft.value : savedInitial;
  const [value, setValue] = useState(() => initialValue);
  const [dirty, setDirty] = useState(() => initialValue !== savedInitial);
  const [conflict, setConflict] = useState<FileContentConflict | null>(null);
  const lastSavedRef = useRef(savedInitial);
  const valueRef = useRef(value);
  const contentVersionRef = useRef(contentVersion);
  valueRef.current = value;
  contentVersionRef.current = contentVersion;

  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  useEffect(
    () =>
      enabled
        ? dirtyRegistry.register(
            fileId,
            () => dirtyRef.current,
            () => valueRef.current === lastSavedRef.current || valueRef.current.trim() === '',
          )
        : undefined,
    [enabled, fileId],
  );

  useEffect(() => {
    const next = read(content);
    if (dirty) return;
    lastSavedRef.current = next;
    setValue(next);
    setDirty(false);
    setConflict(null);
    editorDraftCache.clear(fileId);
  }, [fileId, contentKey, dirty, read, content]);

  const inFlightRef = useRef(false);
  const persistRef = useRef<(next: string, expectedContentVersion: number) => void>(() => {});

  const persist = useCallback(
    (next: string, expectedContentVersion: number) => {
      if (!enabled) return;
      if (next === lastSavedRef.current) {
        setDirty(false);
        return;
      }
      if (inFlightRef.current) return;
      inFlightRef.current = true;

      updateContent.mutate(
        { id: fileId, content: build(next), expectedContentVersion },
        {
          onSuccess: (file) => {
            inFlightRef.current = false;
            lastSavedRef.current = next;
            contentVersionRef.current = file.contentVersion;
            setConflict(null);
            editorDraftCache.clear(fileId);
            if (valueRef.current !== next) {
              persistRef.current(valueRef.current, file.contentVersion);
              return;
            }
            setDirty(false);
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
    [build, enabled, fileId, updateContent],
  );
  persistRef.current = persist;

  const flushSave = useDebouncedCallback((next: string) => {
    persist(next, contentVersionRef.current);
  }, AUTOSAVE_DELAY_MS);

  const saveNow = useCallback(() => {
    flushSave.cancel();
    persist(valueRef.current, contentVersionRef.current);
  }, [flushSave, persist]);

  useEffect(() => (enabled ? forceSaveRegistry.register(saveNow) : undefined), [enabled, saveNow]);

  const onChange = (next: string) => {
    if (!enabled) return;
    setValue(next);
    const isDirty = next !== lastSavedRef.current;
    setDirty(isDirty);
    if (isDirty) {
      editorDraftCache.set(fileId, next, lastSavedRef.current);
    } else {
      editorDraftCache.clear(fileId);
    }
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
        editorDraftCache.clear(fileId);
        return;
      }

      const local = valueRef.current;
      inFlightRef.current = true;
      updateContent.mutate(
        {
          id: fileId,
          content: build(local),
          expectedContentVersion: conflict.contentVersion,
        },
        {
          onSuccess: (file) => {
            inFlightRef.current = false;
            lastSavedRef.current = local;
            contentVersionRef.current = file.contentVersion;
            setConflict(null);
            editorDraftCache.clear(fileId);
            if (valueRef.current !== local) {
              persistRef.current(valueRef.current, file.contentVersion);
              return;
            }
            setDirty(false);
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
