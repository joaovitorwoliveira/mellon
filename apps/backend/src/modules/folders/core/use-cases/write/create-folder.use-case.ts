import { NotFoundException } from '@nestjs/common';
import type { CreateFolderRequest, FolderDto } from '@mellon/shared';
import type { FolderRepositoryContract } from '../../../types';
import { toFolderDto } from '../../helpers/to-folder-dto.helper';

export type CreateFolderDeps = {
  repository: Pick<FolderRepositoryContract, 'findById' | 'create'>;
};

export type CreateFolderInput = { ownerId: string } & CreateFolderRequest;

export async function createFolderUseCase(
  deps: CreateFolderDeps,
  input: CreateFolderInput,
): Promise<FolderDto> {
  const parentId = input.parentId ?? null;
  if (parentId) {
    const parent = await deps.repository.findById(input.ownerId, parentId);
    if (!parent) {
      throw new NotFoundException('Parent folder not found');
    }
  }
  const folder = await deps.repository.create({
    ownerId: input.ownerId,
    name: input.name,
    parentId,
  });
  return toFolderDto(folder);
}
