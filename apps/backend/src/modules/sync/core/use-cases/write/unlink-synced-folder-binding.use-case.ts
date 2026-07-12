import { ConflictException, NotFoundException } from '@nestjs/common';

import type { SyncedFolderBindingRepositoryContract } from '../../../types';

export type UnlinkSyncedFolderBindingDeps = {
  repository: Pick<
    SyncedFolderBindingRepositoryContract,
    'findBindingByWorkspaceAndId' | 'findOpenWritebackPrsByBinding' | 'deleteBinding'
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
  const openPrs = await deps.repository.findOpenWritebackPrsByBinding(existing.id);
  if (openPrs.length > 0) {
    const [openPr] = openPrs;
    throw new ConflictException(
      `Cannot unlink while writeback pull request #${openPr?.number} is still open.`,
    );
  }
  await deps.repository.deleteBinding(existing.id);
}
