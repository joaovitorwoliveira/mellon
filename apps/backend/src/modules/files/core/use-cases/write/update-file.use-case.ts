import { NotFoundException } from '@nestjs/common';
import type { FileWithContentDto, UpdateFileRequest } from '@mellon/shared';
import type { FileRepositoryContract } from '../../../types';
import { toFileWithContentDto } from '../../helpers/to-file-dto.helper';

export type UpdateFileDeps = {
  repository: Pick<FileRepositoryContract, 'findById' | 'update'>;
};

export type UpdateFileInput = {
  workspaceId: string;
  id: string;
} & UpdateFileRequest;

export async function updateFileUseCase(
  deps: UpdateFileDeps,
  input: UpdateFileInput,
): Promise<FileWithContentDto> {
  const file = await deps.repository.findById(input.workspaceId, input.id);
  if (!file) {
    throw new NotFoundException('File not found');
  }
  const updated = await deps.repository.update(input.id, {
    name: input.name,
    sortOrder: input.sortOrder,
  });
  return toFileWithContentDto(updated);
}
