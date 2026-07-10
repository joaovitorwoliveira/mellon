import type { FileNode, NodeKind, TreeNode } from '../types/tree.types';

export function indexById(tree: TreeNode[]): Record<string, TreeNode> {
  const byId: Record<string, TreeNode> = {};
  const walk = (nodes: TreeNode[]) => {
    for (const n of nodes) {
      byId[n.id] = n;
      if (n.type === 'folder') walk(n.children);
    }
  };
  walk(tree);
  return byId;
}

export type FlatRow = {
  id: string;
  name: string;
  type: NodeKind;
  depth: number;
  isFolder: boolean;
  open: boolean;
};

export function flatten(tree: TreeNode[], expanded: Record<string, boolean>): FlatRow[] {
  const rows: FlatRow[] = [];
  const walk = (nodes: TreeNode[], depth: number) => {
    for (const n of nodes) {
      const isFolder = n.type === 'folder';
      const open = !!expanded[n.id];
      rows.push({ id: n.id, name: n.name, type: n.type, depth, isFolder, open });
      if (isFolder && open) walk(n.children, depth + 1);
    }
  };
  walk(tree, 0);
  return rows;
}

export function breadcrumb(tree: TreeNode[], id: string): string[] {
  const path: string[] = [];
  const find = (nodes: TreeNode[], trail: string[]): boolean => {
    for (const n of nodes) {
      const next = [...trail, n.name];
      if (n.id === id) {
        path.push(...next);
        return true;
      }
      if (n.type === 'folder' && find(n.children, next)) return true;
    }
    return false;
  };
  find(tree, []);
  return path;
}

export function allFiles(
  tree: TreeNode[],
  rootLabel: string,
): { node: FileNode; parent: string }[] {
  const out: { node: FileNode; parent: string }[] = [];
  const walk = (nodes: TreeNode[], parent: string) => {
    for (const n of nodes) {
      if (n.type === 'folder') walk(n.children, n.name);
      else out.push({ node: n, parent });
    }
  };
  walk(tree, rootLabel);
  return out;
}

export function findParentFolderId(tree: TreeNode[], nodeId: string): string | null {
  let parent: string | null = null;
  const walk = (nodes: TreeNode[], parentId: string | null): boolean => {
    for (const n of nodes) {
      if (n.id === nodeId) {
        parent = parentId;
        return true;
      }
      if (n.type === 'folder' && walk(n.children, n.id)) return true;
    }
    return false;
  };
  walk(tree, null);
  return parent;
}

export function resolveCreateParentId(tree: TreeNode[], selectedId: string | null): string | null {
  if (!selectedId) return null;
  const node = indexById(tree)[selectedId];
  if (!node) return null;
  if (node.type === 'folder') return node.id;
  return findParentFolderId(tree, selectedId);
}

export function siblingNames(
  tree: TreeNode[],
  parentId: string | null,
  excludeId?: string,
): string[] {
  if (parentId === null) {
    return tree.filter((node) => node.id !== excludeId).map((node) => node.name);
  }
  const parent = indexById(tree)[parentId];
  if (!parent || parent.type !== 'folder') return [];
  return parent.children.filter((node) => node.id !== excludeId).map((node) => node.name);
}

export function folderPathIds(tree: TreeNode[], folderId: string): string[] {
  const path: string[] = [];
  let id: string | null = folderId;
  while (id) {
    path.unshift(id);
    id = findParentFolderId(tree, id);
  }
  return path;
}
