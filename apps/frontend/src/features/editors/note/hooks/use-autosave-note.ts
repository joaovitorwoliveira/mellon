import { useCallback, useEffect, useRef, useState } from 'react';

import type { FileContentConflict, JsonValue, NoteAssetRef } from '@mellon/shared';

import { dirtyRegistry } from '@/common/utils/dirty-registry';
import { forceSaveRegistry } from '@/common/utils/force-save';
import { useUpdateFileContent } from '@/features/explorer/hooks/use-tree';
import { FileConflictError } from '@/features/explorer/utils/file-conflict-error';

import { useDebouncedCallback } from '../../shared/hooks/use-debounced-callback';
import {
  noteContentPayload,
  notePersistedSnapshotKey,
} from '../utils/note-content';

const AUTOSAVE_DELAY_MS = 500;

type UseAutosaveNoteOptions = {
  fileId: string;
  content: JsonValue;
  contentVersion: number;
  onSaved?: (savedKey: string) => void;
  getResolvedAssets: () => Record<string, NoteAssetRef>;
  getUrlToAssetId: () => Record<string, string>;
  enabled?: boolean;
};

export function useAutosaveNote({
  fileId,
  content,
  contentVersion,
  onSaved,
  getResolvedAssets,
  getUrlToAssetId,
  enabled = true,
}: UseAutosaveNoteOptions) {
  const updateContent = useUpdateFileContent();
  const persistedSnapshotKey = notePersistedSnapshotKey(content);
  const [dirty, setDirty] = useState(false);
  const [conflict, setConflict] = useState<FileContentConflict | null>(null);
  const [dirtyKey, setDirtyKey] = useState(() => notePersistedSnapshotKey(content));
  const lastSavedKeyRef = useRef(dirtyKey);
  const latestRef = useRef<{ payload: JsonValue; dirtyKey: string } | null>(null);
  const getResolvedAssetsRef = useRef(getResolvedAssets);
  const getUrlToAssetIdRef = useRef(getUrlToAssetId);
  const contentVersionRef = useRef(contentVersion);
  getResolvedAssetsRef.current = getResolvedAssets;
  getUrlToAssetIdRef.current = getUrlToAssetId;
  contentVersionRef.current = contentVersion;

  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  useEffect(
    () => (enabled ? dirtyRegistry.register(fileId, () => dirtyRef.current) : undefined),
    [enabled, fileId],
  );

  useEffect(() => {
    if (dirty) return;
    const key = notePersistedSnapshotKey(content);
    lastSavedKeyRef.current = key;
    setDirtyKey(key);
    setConflict(null);
  }, [fileId, persistedSnapshotKey, dirty, content]);

  const persist = useCallback(
    (payload: JsonValue, nextDirtyKey: string, expectedContentVersion: number) => {
      if (!enabled) return;
      updateContent.mutate(
        { id: fileId, content: payload, expectedContentVersion },
        {
          onSuccess: () => {
            lastSavedKeyRef.current = nextDirtyKey;
            if (latestRef.current && latestRef.current.dirtyKey !== nextDirtyKey) {
              return;
            }
            setDirtyKey(nextDirtyKey);
            setDirty(false);
            setConflict(null);
            onSaved?.(nextDirtyKey);
          },
          onError: (error) => {
            if (error instanceof FileConflictError) {
              setConflict(error.conflict);
            }
          },
        },
      );
    },
    [enabled, fileId, onSaved, updateContent],
  );

  const flushSave = useDebouncedCallback((payload: JsonValue, nextDirtyKey: string) => {
    persist(payload, nextDirtyKey, contentVersionRef.current);
  }, AUTOSAVE_DELAY_MS);

  const saveNow = useCallback(() => {
    flushSave.flush();
    const latest = latestRef.current;
    if (!latest || latest.dirtyKey === lastSavedKeyRef.current) return;
    flushSave.cancel();
    persist(latest.payload, latest.dirtyKey, contentVersionRef.current);
  }, [flushSave, persist]);

  useEffect(() => (enabled ? forceSaveRegistry.register(saveNow) : undefined), [enabled, saveNow]);

  const onBlocksChange = useCallback(
    (blocks: JsonValue[]) => {
      if (!enabled) return;
      const assets = getResolvedAssetsRef.current();
      const urlToAssetId = getUrlToAssetIdRef.current();
      const payload = noteContentPayload(blocks, assets, urlToAssetId);
      const nextDirtyKey = notePersistedSnapshotKey(payload);
      latestRef.current = { payload, dirtyKey: nextDirtyKey };

      if (nextDirtyKey === lastSavedKeyRef.current) return;

      setDirty(true);
      setDirtyKey(nextDirtyKey);
      flushSave(payload, nextDirtyKey);
    },
    [enabled, flushSave],
  );

  const resolveConflict = useCallback(
    (action: 'reload' | 'keepMine', applyRemote: (content: JsonValue) => void) => {
      if (!conflict) return;

      if (action === 'reload') {
        const key = notePersistedSnapshotKey(conflict.content);
        lastSavedKeyRef.current = key;
        setDirtyKey(key);
        setDirty(false);
        setConflict(null);
        contentVersionRef.current = conflict.contentVersion;
        applyRemote(conflict.content);
        return;
      }

      const latest = latestRef.current;
      if (!latest) return;

      updateContent.mutate(
        {
          id: fileId,
          content: latest.payload,
          expectedContentVersion: conflict.contentVersion,
        },
        {
          onSuccess: () => {
            lastSavedKeyRef.current = latest.dirtyKey;
            setDirtyKey(latest.dirtyKey);
            setDirty(false);
            setConflict(null);
            applyRemote(latest.payload);
          },
          onError: (error) => {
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
    onBlocksChange,
    isSaving: updateContent.isPending,
    isDirty: dirty,
    dirtyKey,
    saveError: updateContent.error,
    conflict,
    resolveConflict,
    saveNow,
    queueSave: saveNow,
  };
}
