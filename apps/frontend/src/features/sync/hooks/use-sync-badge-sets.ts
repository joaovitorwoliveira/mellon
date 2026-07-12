import { useMemo } from 'react';

import type { DivergenceKind, WritebackPrRef } from '@mellon/shared';

import {
  divergenceByFileIdMap,
  syncedFileIdSet,
  syncedFolderIdSet,
  writebackPrByFileIdMap,
} from '../utils/synced-sets';
import { useSyncedFileStates, useSyncedFolderBindings } from './use-github-sync';

export function useSyncBadgeSets() {
  const bindings = useSyncedFolderBindings();
  const fileStates = useSyncedFileStates();

  const syncedFolderIds = useMemo(() => syncedFolderIdSet(bindings.data ?? []), [bindings.data]);
  const syncedFileIds = useMemo(() => syncedFileIdSet(fileStates.data ?? []), [fileStates.data]);
  const divergenceByFileId = useMemo(
    () => divergenceByFileIdMap(fileStates.data ?? []),
    [fileStates.data],
  );
  const writebackPrByFileId = useMemo(
    () => writebackPrByFileIdMap(fileStates.data ?? []),
    [fileStates.data],
  );

  return { syncedFolderIds, syncedFileIds, divergenceByFileId, writebackPrByFileId };
}

export function useFileDivergence(fileId: string | null): DivergenceKind | null {
  const { divergenceByFileId } = useSyncBadgeSets();
  if (!fileId) return null;
  return divergenceByFileId.get(fileId) ?? null;
}

export function useFileWritebackPr(fileId: string | null): WritebackPrRef | null {
  const { writebackPrByFileId } = useSyncBadgeSets();
  if (!fileId) return null;
  return writebackPrByFileId.get(fileId) ?? null;
}
