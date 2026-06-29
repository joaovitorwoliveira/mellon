import type { FileDto } from '@mellon/shared';
import type { FileRepositoryContract } from '../../../types';
import { toFileDto } from '../../helpers/to-file-dto.helper';

export type ListFilesDeps = {
  repository: Pick<FileRepositoryContract, 'findManyByWorkspace'>;
};

export type ListFilesInput = { workspaceId: string; folderId?: string };

export async function listFilesUseCase(
  deps: ListFilesDeps,
  input: ListFilesInput,
): Promise<FileDto[]> {
  const files = await deps.repository.findManyByWorkspace(
    input.workspaceId,
    input.folderId,
  );
  return files.map(toFileDto);
}
