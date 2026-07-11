import type { SyncedFolderBindingDto } from '@mellon/shared';

import type { SyncedFolderBindingRepositoryContract } from '../../../types';
import { toSyncedFolderBindingDto } from '../../helpers/to-synced-folder-binding-dto.helper';

export type ListSyncedFolderBindingsDeps = {
  repository: Pick<SyncedFolderBindingRepositoryContract, 'findBindingsByWorkspace'>;
};

export async function listSyncedFolderBindingsUseCase(
  deps: ListSyncedFolderBindingsDeps,
  workspaceId: string,
): Promise<SyncedFolderBindingDto[]> {
  const rows = await deps.repository.findBindingsByWorkspace(workspaceId);
  return rows.map(toSyncedFolderBindingDto);
}
