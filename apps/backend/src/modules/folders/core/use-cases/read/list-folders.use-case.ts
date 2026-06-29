import type { FolderDto } from '@mellon/shared';
import type { FolderRepositoryContract } from '../../../types';
import { toFolderDto } from '../../helpers/to-folder-dto.helper';

export type ListFoldersDeps = {
  repository: Pick<FolderRepositoryContract, 'findManyByOwner'>;
};

export async function listFoldersUseCase(
  deps: ListFoldersDeps,
  ownerId: string,
): Promise<FolderDto[]> {
  const folders = await deps.repository.findManyByOwner(ownerId);
  return folders.map(toFolderDto);
}
