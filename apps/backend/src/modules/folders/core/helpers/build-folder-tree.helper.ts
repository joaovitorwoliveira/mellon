import type { FolderTreeNode } from '@mellon/shared';
import type { Folder } from '@prisma/client';
import { toFolderDto } from './to-folder-dto.helper';

export function buildFolderTree(
  rows: Folder[],
  rootId: string,
): FolderTreeNode {
  const nodesById = new Map<string, FolderTreeNode>();
  for (const row of rows) {
    nodesById.set(row.id, { ...toFolderDto(row), children: [] });
  }

  const root = nodesById.get(rootId);
  if (!root) {
    throw new Error(`Root folder ${rootId} missing from subtree rows`);
  }

  for (const row of rows) {
    if (row.id === rootId || !row.parentId) {
      continue;
    }
    const parent = nodesById.get(row.parentId);
    const node = nodesById.get(row.id);
    if (parent && node) {
      parent.children.push(node);
    }
  }

  sortChildren(root);
  return root;
}

function sortChildren(node: FolderTreeNode): void {
  node.children.sort(
    (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
  );
  for (const child of node.children) {
    sortChildren(child);
  }
}
