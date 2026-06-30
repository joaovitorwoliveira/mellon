import type { FlatRow } from './tree';
import { findParentFolderId } from './tree';
import type { TreeNode } from '../types/tree.types';

export type DragSource = { id: string; isFolder: boolean };

export function nodeParentId(tree: TreeNode[], nodeId: string): string | null {
  return findParentFolderId(tree, nodeId);
}

export function wouldCreateFolderCycle(
  tree: TreeNode[],
  folderId: string,
  newParentId: string | null,
): boolean {
  if (newParentId === null) return false;
  if (newParentId === folderId) return true;
  let current: string | null = newParentId;
  while (current) {
    if (current === folderId) return true;
    current = findParentFolderId(tree, current);
  }
  return false;
}

export function resolveDropParent(tree: TreeNode[], targetRow: FlatRow | null): string | null {
  if (!targetRow) return null;
  if (targetRow.isFolder) return targetRow.id;
  return findParentFolderId(tree, targetRow.id);
}

export function canDrop(
  tree: TreeNode[],
  source: DragSource,
  parentId: string | null,
): boolean {
  const currentParent = nodeParentId(tree, source.id);
  if (currentParent === parentId) return false;
  if (source.isFolder && wouldCreateFolderCycle(tree, source.id, parentId)) return false;
  return true;
}
