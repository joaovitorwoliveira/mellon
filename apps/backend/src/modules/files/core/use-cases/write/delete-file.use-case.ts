import { NotFoundException } from '@nestjs/common';
import type { FileRepositoryContract } from '../../../types';

export type DeleteFileDeps = {
  repository: Pick<FileRepositoryContract, 'findById' | 'delete'>;
};

export type DeleteFileInput = { workspaceId: string; id: string };

export async function deleteFileUseCase(
  deps: DeleteFileDeps,
  input: DeleteFileInput,
): Promise<void> {
  const file = await deps.repository.findById(input.workspaceId, input.id);
  if (!file) {
    throw new NotFoundException('File not found');
  }
  await deps.repository.delete(input.id);
}
