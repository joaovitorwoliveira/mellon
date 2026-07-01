import { NotFoundException } from '@nestjs/common';

import type { FolderDto } from '@mellon/shared';

import type { FolderRepositoryContract } from '../../../types';
import { toFolderDto } from '../../helpers/to-folder-dto.helper';

export type GetFolderDeps = {
  repository: Pick<FolderRepositoryContract, 'findById'>;
};

export type GetFolderInput = { workspaceId: string; id: string };

export async function getFolderUseCase(
  deps: GetFolderDeps,
  input: GetFolderInput,
): Promise<FolderDto> {
  const folder = await deps.repository.findById(input.workspaceId, input.id);
  if (!folder) {
    throw new NotFoundException('Folder not found');
  }
  return toFolderDto(folder);
}
