import { NotFoundException } from '@nestjs/common';
import type { FileWithContentDto } from '@mellon/shared';
import type { FileRepositoryContract } from '../../../types';
import { toFileWithContentDto } from '../../helpers/to-file-dto.helper';

export type GetFileDeps = {
  repository: Pick<FileRepositoryContract, 'findById'>;
};

export type GetFileInput = { workspaceId: string; id: string };

export async function getFileUseCase(
  deps: GetFileDeps,
  input: GetFileInput,
): Promise<FileWithContentDto> {
  const file = await deps.repository.findById(input.workspaceId, input.id);
  if (!file) {
    throw new NotFoundException('File not found');
  }
  return toFileWithContentDto(file);
}
