import type { FileNode, NodeKind, TreeNode } from '../types/workspace.types';

/** Flat id → node lookup, backing breadcrumbs, recents, and selection reads. */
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

/** Depth-first flatten of the visible tree (collapsed folders hide children). */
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

/** Names from root to the node, for the editor-header breadcrumb. */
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

/** Every file with its parent folder name (palette "Go to" hint). */
export function allFiles(tree: TreeNode[]): { node: FileNode; parent: string }[] {
  const out: { node: FileNode; parent: string }[] = [];
  const walk = (nodes: TreeNode[], parent: string) => {
    for (const n of nodes) {
      if (n.type === 'folder') walk(n.children, n.name);
      else out.push({ node: n, parent });
    }
  };
  walk(tree, 'Workspace');
  return out;
}
