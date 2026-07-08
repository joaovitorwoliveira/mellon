import { ConflictException, NotFoundException } from '@nestjs/common';

import {
  computeSearchText,
  DUPLICATE_NAME_HINT,
  nameCollides,
  type FileType,
  type FileWithContentDto,
  type JsonValue,
  type UpdateFileRequest,
  type WorkspaceEvent,
} from '@mellon/shared';

import type { FileRepositoryContract } from '../../../types';
import { toFileWithContentDto } from '../../helpers/to-file-dto.helper';
import { requireFileNameWithType } from '../../helpers/validate-file-name.helper';

export type UpdateFileDeps = {
  repository: Pick<FileRepositoryContract, 'findById' | 'findManyByWorkspace' | 'update'>;
  emitEvent?: (event: WorkspaceEvent) => void;
};

export type UpdateFileInput = {
  workspaceId: string;
  id: string;
  actorUserId: string;
} & UpdateFileRequest;

export async function updateFileUseCase(
  deps: UpdateFileDeps,
  input: UpdateFileInput,
): Promise<FileWithContentDto> {
  const file = await deps.repository.findById(input.workspaceId, input.id);
  if (!file) {
    throw new NotFoundException('File not found');
  }
  const patch: { name?: string; sortOrder?: number; type?: FileType; searchText?: string } = {};
  if (input.name !== undefined) {
    patch.name = input.name;
    patch.type = requireFileNameWithType(input.name);
    if (patch.type !== file.type) {
      patch.searchText = computeSearchText(patch.type, file.content as JsonValue);
    }
    const siblings = await deps.repository.findManyByWorkspace(input.workspaceId, file.folderId);
    const siblingNames = siblings
      .filter((sibling) => sibling.id !== input.id)
      .map((sibling) => sibling.name);
    if (nameCollides({ name: input.name, siblingNames })) {
      throw new ConflictException(DUPLICATE_NAME_HINT);
    }
  }
  if (input.sortOrder !== undefined) patch.sortOrder = input.sortOrder;
  const updated = await deps.repository.update(input.id, patch);
  deps.emitEvent?.({
    type: 'file.renamed',
    workspaceId: input.workspaceId,
    fileId: input.id,
    actorUserId: input.actorUserId,
  });
  return toFileWithContentDto(updated);
}
