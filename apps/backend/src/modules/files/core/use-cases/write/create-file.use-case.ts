import type {
  CreateFileRequest,
  FileWithContentDto,
  FolderDto,
} from '@mellon/shared';
import type { FileRepositoryContract } from '../../../types';
import { defaultContentFor } from '../../helpers/default-content.helper';
import { toFileWithContentDto } from '../../helpers/to-file-dto.helper';

export type CreateFileDeps = {
  repository: Pick<FileRepositoryContract, 'create'>;
  getFolder: (workspaceId: string, id: string) => Promise<FolderDto>;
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
  const file = await deps.repository.create({
    workspaceId: input.workspaceId,
    createdById: input.createdById,
    name: input.name,
    type: input.type,
    folderId,
    content: input.content ?? defaultContentFor(input.type),
  });
  return toFileWithContentDto(file);
}
