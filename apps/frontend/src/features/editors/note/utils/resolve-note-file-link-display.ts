import type { TreeNode } from '@/features/explorer/types/tree.types';
import { indexById } from '@/features/explorer/utils/tree';

export type NoteFileLinkDisplay = {
  label: string;
  broken: boolean;
};

export function resolveNoteFileLinkDisplay(
  fileId: string,
  fallbackText: string,
  tree: TreeNode[],
): NoteFileLinkDisplay {
  const node = indexById(tree)[fileId];
  if (!node || node.type === 'folder') {
    return { label: fallbackText || fileId, broken: true };
  }
  return { label: node.name, broken: false };
}
