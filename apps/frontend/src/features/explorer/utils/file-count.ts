import type { TreeNode } from '@/features/explorer/types/tree.types';

export function countFilesInTree(tree: TreeNode[]): number {
  let count = 0;
  const walk = (nodes: TreeNode[]) => {
    for (const node of nodes) {
      if (node.type === 'folder') walk(node.children);
      else count += 1;
    }
  };
  walk(tree);
  return count;
}

export function countFilesInSubtree(tree: TreeNode[], folderId: string): number {
  let count = 0;
  const walk = (nodes: TreeNode[]) => {
    for (const node of nodes) {
      if (node.type === 'folder') {
        if (node.id === folderId) {
          count += countFilesInTree(node.children);
          return true;
        }
        if (walk(node.children)) return true;
      }
    }
    return false;
  };
  walk(tree);
  return count;
}
