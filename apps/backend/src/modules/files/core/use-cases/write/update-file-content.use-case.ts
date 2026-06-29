import { NotFoundException } from '@nestjs/common';
import type { FileWithContentDto, JsonValue } from '@mellon/shared';
import type { FileRepositoryContract } from '../../../types';
import { toFileWithContentDto } from '../../helpers/to-file-dto.helper';

export type UpdateFileContentDeps = {
  repository: Pick<FileRepositoryContract, 'findById' | 'updateContent'>;
};

export type UpdateFileContentInput = {
  workspaceId: string;
  id: string;
  content: JsonValue;
};

export async function updateFileContentUseCase(
  deps: UpdateFileContentDeps,
  input: UpdateFileContentInput,
): Promise<FileWithContentDto> {
  const file = await deps.repository.findById(input.workspaceId, input.id);
  if (!file) {
    throw new NotFoundException('File not found');
  }
  const updated = await deps.repository.updateContent(input.id, input.content);
  return toFileWithContentDto(updated);
}
