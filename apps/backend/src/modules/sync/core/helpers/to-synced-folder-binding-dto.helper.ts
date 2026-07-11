import type { SyncedFolderBinding } from '@prisma/client';

import type { SyncedFolderBindingDto } from '@mellon/shared';

export function toSyncedFolderBindingDto(row: SyncedFolderBinding): SyncedFolderBindingDto {
  return {
    id: row.id,
    repoConnectionId: row.repoConnectionId,
    folderId: row.folderId,
    repoPath: row.repoPath,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
