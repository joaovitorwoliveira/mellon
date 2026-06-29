import type { FileDto } from '@mellon/shared';
import type { FileRepositoryContract } from '../../../types';
import { toFileDto } from '../../helpers/to-file-dto.helper';

export type ListFilesDeps = {
  repository: Pick<FileRepositoryContract, 'findManyByOwner'>;
};

export type ListFilesInput = { ownerId: string; folderId?: string };

export async function listFilesUseCase(
  deps: ListFilesDeps,
  input: ListFilesInput,
): Promise<FileDto[]> {
  const files = await deps.repository.findManyByOwner(
    input.ownerId,
    input.folderId,
  );
  return files.map(toFileDto);
}
