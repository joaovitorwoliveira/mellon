import { NotFoundException } from '@nestjs/common';

import type { WorkspaceEvent } from '@mellon/shared';

import type { FolderRepositoryContract } from '../../../types';

export type DeleteFolderDeps = {
  repository: Pick<FolderRepositoryContract, 'findById' | 'delete'>;
  emitEvent?: (event: WorkspaceEvent) => void;
};

export type DeleteFolderInput = {
  workspaceId: string;
  id: string;
  actorUserId: string;
};

export async function deleteFolderUseCase(
  deps: DeleteFolderDeps,
  input: DeleteFolderInput,
): Promise<void> {
  const folder = await deps.repository.findById(input.workspaceId, input.id);
  if (!folder) {
    throw new NotFoundException('Folder not found');
  }
  await deps.repository.delete(input.id);
  deps.emitEvent?.({
    type: 'folder.deleted',
    workspaceId: input.workspaceId,
    folderId: input.id,
    actorUserId: input.actorUserId,
  });
}
