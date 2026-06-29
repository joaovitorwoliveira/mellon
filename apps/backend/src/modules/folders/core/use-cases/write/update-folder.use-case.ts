import { NotFoundException } from '@nestjs/common';
import type { FolderDto, UpdateFolderRequest } from '@mellon/shared';
import type { FolderRepositoryContract } from '../../../types';
import { toFolderDto } from '../../helpers/to-folder-dto.helper';

export type UpdateFolderDeps = {
  repository: Pick<FolderRepositoryContract, 'findById' | 'update'>;
};

export type UpdateFolderInput = {
  workspaceId: string;
  id: string;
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
  return toFolderDto(updated);
}
