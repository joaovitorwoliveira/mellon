import { NotFoundException } from '@nestjs/common';
import type {
  FolderDto,
  UpdateFolderRequest,
  WorkspaceEvent,
} from '@mellon/shared';
import type { FolderRepositoryContract } from '../../../types';
import { toFolderDto } from '../../helpers/to-folder-dto.helper';

export type UpdateFolderDeps = {
  repository: Pick<FolderRepositoryContract, 'findById' | 'update'>;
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
