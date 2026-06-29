import { NotFoundException } from '@nestjs/common';
import type { FolderTreeNode } from '@mellon/shared';
import type { FolderRepositoryContract } from '../../../types';
import { buildFolderTree } from '../../helpers/build-folder-tree.helper';

export type GetFolderTreeDeps = {
  repository: Pick<FolderRepositoryContract, 'findById' | 'findSubtree'>;
};

export type GetFolderTreeInput = { ownerId: string; rootId: string };

export async function getFolderTreeUseCase(
  deps: GetFolderTreeDeps,
  input: GetFolderTreeInput,
): Promise<FolderTreeNode> {
  const root = await deps.repository.findById(input.ownerId, input.rootId);
  if (!root) {
    throw new NotFoundException('Folder not found');
  }
  const rows = await deps.repository.findSubtree(input.ownerId, input.rootId);
  return buildFolderTree(rows, input.rootId);
}
