import type { QueryClient } from '@tanstack/react-query';

import type { WorkspaceEvent } from '@mellon/shared';

import { dirtyRegistry } from '@/common/utils/dirty-registry';
import { fileQueryKey, treeQueryKey } from '@/features/explorer/hooks/use-tree';
import {
  syncedFileStatesQueryKey,
  syncedFolderBindingsQueryKey,
} from '@/features/sync/hooks/use-github-sync';

import { liveCanvasSessionRegistry } from './live-canvas-session-registry';

export function applyWorkspaceEvent(
  event: WorkspaceEvent,
  qc: QueryClient,
  workspaceId: string,
): void {
  switch (event.type) {
    case 'file.content.updated': {
      if (liveCanvasSessionRegistry.has(event.fileId)) return;
      if (dirtyRegistry.shouldHoldRemote(event.fileId)) return;
      qc.setQueryData(fileQueryKey(workspaceId, event.fileId), (prev) =>
        prev
          ? {
              ...prev,
              content: event.content,
              updatedAt: event.updatedAt,
              contentVersion: event.contentVersion,
            }
          : prev,
      );
      qc.invalidateQueries({ queryKey: treeQueryKey(workspaceId) });
      return;
    }
    default:
      qc.invalidateQueries({ queryKey: treeQueryKey(workspaceId) });
      qc.invalidateQueries({ queryKey: syncedFolderBindingsQueryKey(workspaceId) });
      qc.invalidateQueries({ queryKey: syncedFileStatesQueryKey(workspaceId) });
  }
}
