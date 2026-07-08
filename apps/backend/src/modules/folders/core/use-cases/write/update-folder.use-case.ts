import { ConflictException, NotFoundException } from '@nestjs/common';

import {
  DUPLICATE_NAME_HINT,
  nameCollides,
  type FolderDto,
  type UpdateFolderRequest,
  type WorkspaceEvent,
} from '@mellon/shared';

import type { FolderRepositoryContract } from '../../../types';
import { toFolderDto } from '../../helpers/to-folder-dto.helper';

export type UpdateFolderDeps = {
  repository: Pick<FolderRepositoryContract, 'findById' | 'findManyByParent' | 'update'>;
  emitEvent?: (event: WorkspaceEvent) => void;
};

export type UpdateFolderInput = {
  workspaceId: string;
  id: string;
  actorUserId: string;
} & UpdateFolderRequest;

export async function updateFolderUseCase(
  deps: UpdateFolderDeps,
  input: UpdateFolderInput,
): Promise<FolderDto> {
  const folder = await deps.repository.findById(input.workspaceId, input.id);
  if (!folder) {
    throw new NotFoundException('Folder not found');
  }
  if (input.name !== undefined) {
    const siblings = await deps.repository.findManyByParent(input.workspaceId, folder.parentId);
    const siblingNames = siblings
      .filter((sibling) => sibling.id !== input.id)
      .map((sibling) => sibling.name);
    if (nameCollides({ name: input.name, siblingNames })) {
      throw new ConflictException(DUPLICATE_NAME_HINT);
    }
  }
  const updated = await deps.repository.update(input.id, {
    name: input.name,
    sortOrder: input.sortOrder,
  });
  deps.emitEvent?.({
    type: 'folder.renamed',
    workspaceId: input.workspaceId,
    folderId: input.id,
    actorUserId: input.actorUserId,
  });
  return toFolderDto(updated);
}
