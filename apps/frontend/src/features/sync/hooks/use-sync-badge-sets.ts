import { useMemo } from 'react';

import { isFileSynced, syncedFileIdSet, syncedFolderIdSet } from '../utils/synced-sets';
import { useSyncedFileStates, useSyncedFolderBindings } from './use-github-sync';

export function useSyncBadgeSets() {
  const bindings = useSyncedFolderBindings();
  const fileStates = useSyncedFileStates();

  const syncedFolderIds = useMemo(() => syncedFolderIdSet(bindings.data ?? []), [bindings.data]);
  const syncedFileIds = useMemo(() => syncedFileIdSet(fileStates.data ?? []), [fileStates.data]);

  return { syncedFolderIds, syncedFileIds };
}

export function useIsFileSynced(fileId: string | null): boolean {
  const { syncedFileIds } = useSyncBadgeSets();
  if (!fileId) return false;
  return isFileSynced(syncedFileIds, fileId);
}
