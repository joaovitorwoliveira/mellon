import type { DivergenceKind, SyncedFileStateDto, SyncedFolderBindingDto } from '@mellon/shared';

export function syncedFolderIdSet(bindings: SyncedFolderBindingDto[]): Set<string> {
  return new Set(bindings.map((binding) => binding.folderId));
}

export function syncedFileIdSet(states: SyncedFileStateDto[]): Set<string> {
  return new Set(states.map((state) => state.fileId));
}

export function divergenceByFileIdMap(states: SyncedFileStateDto[]): Map<string, DivergenceKind> {
  return new Map(states.map((state) => [state.fileId, state.divergence]));
}

export function isFolderSynced(syncedFolderIds: Set<string>, folderId: string): boolean {
  return syncedFolderIds.has(folderId);
}
