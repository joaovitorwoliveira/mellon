import { NotFoundException } from '@nestjs/common';
import type {
  FileType,
  FileWithContentDto,
  UpdateFileRequest,
} from '@mellon/shared';
import type { FileRepositoryContract } from '../../../types';
import { requireFileNameWithType } from '../../helpers/validate-file-name.helper';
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
  const patch: { name?: string; sortOrder?: number; type?: FileType } = {};
  if (input.name !== undefined) {
    patch.name = input.name;
    patch.type = requireFileNameWithType(input.name);
  }
  if (input.sortOrder !== undefined) patch.sortOrder = input.sortOrder;
  const updated = await deps.repository.update(input.id, patch);
  return toFileWithContentDto(updated);
}
