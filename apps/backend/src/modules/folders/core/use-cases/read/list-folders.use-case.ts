import type { FolderDto } from '@mellon/shared';

import type { FolderRepositoryContract } from '../../../types';
import { toFolderDto } from '../../helpers/to-folder-dto.helper';

export type ListFoldersDeps = {
  repository: Pick<FolderRepositoryContract, 'findManyByWorkspace'>;
};

export async function listFoldersUseCase(
  deps: ListFoldersDeps,
  workspaceId: string,
): Promise<FolderDto[]> {
  const folders = await deps.repository.findManyByWorkspace(workspaceId);
  return folders.map(toFolderDto);
}
