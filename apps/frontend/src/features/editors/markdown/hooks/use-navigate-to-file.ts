import { useCallback } from 'react';

import { useTree } from '@/features/explorer/hooks/use-tree';
import { useNavigation } from '@/features/explorer/store/navigation.store';
import { findParentFolderId, folderPathIds, indexById } from '@/features/explorer/utils/tree';

export function useNavigateToFile() {
  const { data: tree = [] } = useTree();
  const select = useNavigation((s) => s.select);
  const expandFolders = useNavigation((s) => s.expandFolders);

  return useCallback(
    (fileId: string) => {
      const node = indexById(tree)[fileId];
      if (!node || node.type === 'folder') return;

      const folderId = findParentFolderId(tree, fileId);
      if (folderId) expandFolders(folderPathIds(tree, folderId));
      select(fileId);
    },
    [expandFolders, select, tree],
  );
}
