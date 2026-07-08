import { NotFoundException } from '@nestjs/common';

import { buildCopyName, type FolderDto } from '@mellon/shared';

import type { FolderRepositoryContract } from '../../../types';
import { toFolderDto } from '../../helpers/to-folder-dto.helper';

export type CloneSubtreeStructureDeps = {
  repository: Pick<
    FolderRepositoryContract,
    'findById' | 'findSubtree' | 'findManyByParent' | 'createSubtree'
  >;
};

export type CloneSubtreeStructureInput = {
  workspaceId: string;
  rootId: string;
  actorUserId: string;
};

export type CloneSubtreeStructureResult = {
  root: FolderDto;
  idMap: Record<string, string>;
};

export async function cloneSubtreeStructureUseCase(
  deps: CloneSubtreeStructureDeps,
  input: CloneSubtreeStructureInput,
): Promise<CloneSubtreeStructureResult> {
  const root = await deps.repository.findById(input.workspaceId, input.rootId);
  if (!root) {
    throw new NotFoundException('Folder not found');
  }

  const [subtree, siblings] = await Promise.all([
    deps.repository.findSubtree(input.workspaceId, input.rootId),
    deps.repository.findManyByParent(input.workspaceId, root.parentId),
  ]);

  const rootName = buildCopyName({
    originalName: root.name,
    isFolder: true,
    siblingNames: siblings
      .filter((sibling) => sibling.id !== root.id)
      .map((sibling) => sibling.name),
  });

  const descendants = subtree
    .filter((node) => node.id !== root.id)
    .map((node) => ({ id: node.id, name: node.name, parentId: node.parentId as string }));

  const { root: newRoot, idMap } = await deps.repository.createSubtree({
    workspaceId: input.workspaceId,
    createdById: input.actorUserId,
    rootId: root.id,
    rootParentId: root.parentId,
    rootName,
    descendants,
  });

  return { root: toFolderDto(newRoot), idMap };
}
