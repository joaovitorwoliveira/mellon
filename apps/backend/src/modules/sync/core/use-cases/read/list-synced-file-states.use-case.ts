import type { SyncedFileStateDto } from '@mellon/shared';

import type { SyncedFolderBindingRepositoryContract } from '../../../types';
import { toSyncedFileStateDto } from '../../helpers/to-synced-file-state-dto.helper';

export type ListSyncedFileStatesDeps = {
  repository: Pick<SyncedFolderBindingRepositoryContract, 'findFileStatesByWorkspace'>;
};

export async function listSyncedFileStatesUseCase(
  deps: ListSyncedFileStatesDeps,
  workspaceId: string,
): Promise<SyncedFileStateDto[]> {
  const rows = await deps.repository.findFileStatesByWorkspace(workspaceId);
  return rows.map(toSyncedFileStateDto);
}
