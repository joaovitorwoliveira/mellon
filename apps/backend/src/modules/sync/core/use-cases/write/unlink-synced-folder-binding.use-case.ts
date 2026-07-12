import { NotFoundException } from '@nestjs/common';

import type { SyncedFolderBindingRepositoryContract } from '../../../types';

export type UnlinkSyncedFolderBindingDeps = {
  repository: Pick<
    SyncedFolderBindingRepositoryContract,
    'findBindingByWorkspaceAndId' | 'deleteBinding'
  >;
};

export type UnlinkSyncedFolderBindingInput = {
  workspaceId: string;
  id: string;
};

export async function unlinkSyncedFolderBindingUseCase(
  deps: UnlinkSyncedFolderBindingDeps,
  input: UnlinkSyncedFolderBindingInput,
): Promise<void> {
  const existing = await deps.repository.findBindingByWorkspaceAndId(input.workspaceId, input.id);
  if (!existing) {
    throw new NotFoundException('Synced folder binding not found');
  }
  await deps.repository.deleteBinding(existing.id);
}
