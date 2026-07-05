import { useEffect } from 'react';

import { useNavigation } from '../store/navigation.store';
import type { FileNode, FolderNode, TreeNode } from '../types/tree.types';
import { useTree } from './use-tree';

export function useStarterKitReveal(): void {
  const { data: tree } = useTree();
  const pendingStarterReveal = useNavigation((s) => s.pendingStarterReveal);
  const setPendingStarterReveal = useNavigation((s) => s.setPendingStarterReveal);
  const expandFolders = useNavigation((s) => s.expandFolders);
  const select = useNavigation((s) => s.select);

  useEffect(() => {
    if (!pendingStarterReveal || !tree?.length) return;

    const firstFolder = tree.find(isFolder);
    const firstFile = firstFolder?.children.find(isFile) ?? tree.find(isFile);

    if (firstFolder) expandFolders([firstFolder.id]);
    if (firstFile) select(firstFile.id);
    setPendingStarterReveal(false);
  }, [pendingStarterReveal, tree, expandFolders, select, setPendingStarterReveal]);
}

function isFolder(node: TreeNode): node is FolderNode {
  return node.type === 'folder';
}

function isFile(node: TreeNode): node is FileNode {
  return node.type !== 'folder';
}
