import { useQuery, type QueryClient } from '@tanstack/react-query';

import { useNavigation } from '@/features/explorer/store/navigation.store';
import { useActiveWorkspace } from '@/features/workspaces/store/active-workspace.store';

import * as filesApi from '../api/files.api';

export function fileBacklinksQueryKey(workspaceId: string | null, fileId: string | null) {
  return ['file-backlinks', workspaceId, fileId] as const;
}

export function useFileBacklinks(fileId: string | null) {
  const { activeWorkspaceId } = useActiveWorkspace();

  return useQuery({
    queryKey: fileBacklinksQueryKey(activeWorkspaceId, fileId),
    queryFn: () => filesApi.getFileBacklinks(fileId!),
    enabled: !!activeWorkspaceId && !!fileId,
  });
}

export function invalidateOpenFileBacklinks(qc: QueryClient, workspaceId: string): void {
  const selected = useNavigation.getState().selected;
  if (!selected) return;
  void qc.invalidateQueries({ queryKey: fileBacklinksQueryKey(workspaceId, selected) });
}
