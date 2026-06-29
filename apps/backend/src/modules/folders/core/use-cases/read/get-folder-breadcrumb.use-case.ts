import { NotFoundException } from '@nestjs/common';
import type { FolderDto } from '@mellon/shared';
import type { FolderRepositoryContract } from '../../../types';
import { toFolderDto } from '../../helpers/to-folder-dto.helper';

export type GetFolderBreadcrumbDeps = {
  repository: Pick<FolderRepositoryContract, 'findById' | 'findBreadcrumb'>;
};

export type GetFolderBreadcrumbInput = { workspaceId: string; id: string };

export async function getFolderBreadcrumbUseCase(
  deps: GetFolderBreadcrumbDeps,
  input: GetFolderBreadcrumbInput,
): Promise<FolderDto[]> {
  const folder = await deps.repository.findById(input.workspaceId, input.id);
  if (!folder) {
    throw new NotFoundException('Folder not found');
  }
  const chain = await deps.repository.findBreadcrumb(
    input.workspaceId,
    input.id,
  );
  return chain.map(toFolderDto);
}
