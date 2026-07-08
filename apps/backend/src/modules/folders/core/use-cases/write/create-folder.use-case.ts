import { ConflictException, NotFoundException } from '@nestjs/common';

import {
  DUPLICATE_NAME_HINT,
  nameCollides,
  type CreateFolderRequest,
  type FolderDto,
  type WorkspaceEvent,
} from '@mellon/shared';

import type { FolderRepositoryContract } from '../../../types';
import { toFolderDto } from '../../helpers/to-folder-dto.helper';

export type CreateFolderDeps = {
  repository: Pick<FolderRepositoryContract, 'findById' | 'findManyByParent' | 'create'>;
  emitEvent?: (event: WorkspaceEvent) => void;
};

export type CreateFolderInput = {
  workspaceId: string;
  createdById: string;
} & CreateFolderRequest;

export async function createFolderUseCase(
  deps: CreateFolderDeps,
  input: CreateFolderInput,
): Promise<FolderDto> {
  const parentId = input.parentId ?? null;
  if (parentId) {
    const parent = await deps.repository.findById(input.workspaceId, parentId);
    if (!parent) {
      throw new NotFoundException('Parent folder not found');
    }
  }
  const siblings = await deps.repository.findManyByParent(input.workspaceId, parentId);
  if (nameCollides({ name: input.name, siblingNames: siblings.map((sibling) => sibling.name) })) {
    throw new ConflictException(DUPLICATE_NAME_HINT);
  }
  const folder = await deps.repository.create({
    workspaceId: input.workspaceId,
    createdById: input.createdById,
    name: input.name,
    parentId,
  });
  deps.emitEvent?.({
    type: 'folder.created',
    workspaceId: input.workspaceId,
    folderId: folder.id,
    actorUserId: input.createdById,
  });
  return toFolderDto(folder);
}
