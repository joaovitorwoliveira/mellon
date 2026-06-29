import { NotFoundException } from '@nestjs/common';
import type { FolderRepositoryContract } from '../../../types';

export type DeleteFolderDeps = {
  repository: Pick<FolderRepositoryContract, 'findById' | 'delete'>;
};

export type DeleteFolderInput = { workspaceId: string; id: string };

export async function deleteFolderUseCase(
  deps: DeleteFolderDeps,
  input: DeleteFolderInput,
): Promise<void> {
  const folder = await deps.repository.findById(input.workspaceId, input.id);
  if (!folder) {
    throw new NotFoundException('Folder not found');
  }
  await deps.repository.delete(input.id);
}
