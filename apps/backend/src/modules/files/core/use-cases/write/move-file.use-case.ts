import { ConflictException, NotFoundException } from '@nestjs/common';

import {
  DUPLICATE_NAME_HINT,
  nameCollides,
  type FileWithContentDto,
  type FolderDto,
  type WorkspaceEvent,
} from '@mellon/shared';

import type { FileRepositoryContract } from '../../../types';
import { toFileWithContentDto } from '../../helpers/to-file-dto.helper';

export type MoveFileDeps = {
  repository: Pick<FileRepositoryContract, 'findById' | 'findManyByWorkspace' | 'updateFolder'>;
  getFolder: (workspaceId: string, id: string) => Promise<FolderDto>;
  emitEvent?: (event: WorkspaceEvent) => void;
};

export type MoveFileInput = {
  workspaceId: string;
  id: string;
  folderId: string | null;
  actorUserId: string;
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
  const siblings = await deps.repository.findManyByWorkspace(input.workspaceId, input.folderId);
  const siblingNames = siblings
    .filter((sibling) => sibling.id !== input.id)
    .map((sibling) => sibling.name);
  if (nameCollides({ name: file.name, siblingNames })) {
    throw new ConflictException(DUPLICATE_NAME_HINT);
  }
  const moved = await deps.repository.updateFolder(input.id, input.folderId);
  deps.emitEvent?.({
    type: 'file.moved',
    workspaceId: input.workspaceId,
    fileId: input.id,
    actorUserId: input.actorUserId,
  });
  return toFileWithContentDto(moved);
}
