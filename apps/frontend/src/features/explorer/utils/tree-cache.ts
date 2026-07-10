import type { FileDto, FolderDto, Locale } from '@mellon/shared';

import type { TreeNode } from '@/features/explorer/types/tree.types';

import { fileToNode, folderToNode } from './build-tree';

function sortSiblings(nodes: TreeNode[], sortOrders: Map<string, number>): TreeNode[] {
  return [...nodes].sort((a, b) => {
    const aOrder = sortOrders.get(a.id) ?? 0;
    const bOrder = sortOrders.get(b.id) ?? 0;
    if (aOrder !== bOrder) return aOrder - bOrder;
    return a.name.localeCompare(b.name);
  });
}

function findNode(tree: TreeNode[], id: string): TreeNode | null {
  for (const node of tree) {
    if (node.id === id) return node;
    if (node.type === 'folder') {
      const found = findNode(node.children, id);
      if (found) return found;
    }
  }
  return null;
}

function insertUnderParent(
  tree: TreeNode[],
  parentId: string | null,
  node: TreeNode,
  sortOrder: number,
): TreeNode[] {
  if (parentId === null) {
    return sortSiblings([...tree, node], new Map([[node.id, sortOrder]]));
  }

  return tree.map((entry) => {
    if (entry.type === 'folder' && entry.id === parentId) {
      return {
        ...entry,
        children: sortSiblings([...entry.children, node], new Map([[node.id, sortOrder]])),
      };
    }
    if (entry.type === 'folder') {
      return { ...entry, children: insertUnderParent(entry.children, parentId, node, sortOrder) };
    }
    return entry;
  });
}

export function insertFolderNode(tree: TreeNode[], folder: FolderDto): TreeNode[] {
  return insertUnderParent(tree, folder.parentId, folderToNode(folder), folder.sortOrder);
}

export function insertFileNode(tree: TreeNode[], file: FileDto, locale: Locale): TreeNode[] {
  return insertUnderParent(tree, file.folderId, fileToNode(file, locale), file.sortOrder);
}

export function renameNode(tree: TreeNode[], id: string, name: string): TreeNode[] {
  return tree.map((node) => {
    if (node.id === id) return { ...node, name };
    if (node.type === 'folder') {
      return { ...node, children: renameNode(node.children, id, name) };
    }
    return node;
  });
}

export function removeNode(tree: TreeNode[], id: string): TreeNode[] {
  return tree
    .filter((node) => node.id !== id)
    .map((node) =>
      node.type === 'folder' ? { ...node, children: removeNode(node.children, id) } : node,
    );
}

export function moveNode(tree: TreeNode[], id: string, newParentId: string | null): TreeNode[] {
  const node = findNode(tree, id);
  if (!node) return tree;
  const without = removeNode(tree, id);
  return insertUnderParent(without, newParentId, node, 0);
}
