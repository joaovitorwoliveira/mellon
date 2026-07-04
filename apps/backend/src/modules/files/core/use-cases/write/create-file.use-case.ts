import {
  computeSearchText,
  type CreateFileRequest,
  type FileWithContentDto,
  type FolderDto,
  type WorkspaceEvent,
} from '@mellon/shared';

import type { FileRepositoryContract } from '../../../types';
import { defaultContentFor } from '../../helpers/default-content.helper';
import { toFileWithContentDto } from '../../helpers/to-file-dto.helper';
import { requireMatchingFileType } from '../../helpers/validate-file-name.helper';

export type CreateFileDeps = {
  repository: Pick<FileRepositoryContract, 'create'>;
  getFolder: (workspaceId: string, id: string) => Promise<FolderDto>;
  emitEvent?: (event: WorkspaceEvent) => void;
};

export type CreateFileInput = {
  workspaceId: string;
  createdById: string;
} & CreateFileRequest;

export async function createFileUseCase(
  deps: CreateFileDeps,
  input: CreateFileInput,
): Promise<FileWithContentDto> {
  const folderId = input.folderId ?? null;
  if (folderId) {
    await deps.getFolder(input.workspaceId, folderId);
  }
  requireMatchingFileType(input.name, input.type);
  const content = input.content ?? defaultContentFor(input.type);
  const file = await deps.repository.create({
    workspaceId: input.workspaceId,
    createdById: input.createdById,
    name: input.name,
    type: input.type,
    folderId,
    content,
    searchText: computeSearchText(input.type, content),
  });
  deps.emitEvent?.({
    type: 'file.created',
    workspaceId: input.workspaceId,
    fileId: file.id,
    actorUserId: input.createdById,
  });
  return toFileWithContentDto(file);
}
