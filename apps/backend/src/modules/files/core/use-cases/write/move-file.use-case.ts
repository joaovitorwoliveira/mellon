import { NotFoundException } from '@nestjs/common';
import type { FileWithContentDto, FolderDto } from '@mellon/shared';
import type { FileRepositoryContract } from '../../../types';
import { toFileWithContentDto } from '../../helpers/to-file-dto.helper';

export type MoveFileDeps = {
  repository: Pick<FileRepositoryContract, 'findById' | 'updateFolder'>;
  getFolder: (workspaceId: string, id: string) => Promise<FolderDto>;
};

export type MoveFileInput = {
  workspaceId: string;
  id: string;
  folderId: string | null;
};

export async function moveFileUseCase(
  deps: MoveFileDeps,
  input: MoveFileInput,
): Promise<FileWithContentDto> {
  const file = await deps.repository.findById(input.workspaceId, input.id);
  if (!file) {
    throw new NotFoundException('File not found');
  }
  if (input.folderId !== null) {
    await deps.getFolder(input.workspaceId, input.folderId);
  }
  const moved = await deps.repository.updateFolder(input.id, input.folderId);
  return toFileWithContentDto(moved);
}
