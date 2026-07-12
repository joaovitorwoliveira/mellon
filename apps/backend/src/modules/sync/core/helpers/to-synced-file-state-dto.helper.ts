import type { DivergenceKind as PrismaDivergenceKind, SyncedFileState } from '@prisma/client';

import type { DivergenceKind, SyncedFileStateDto, WritebackPrRef } from '@mellon/shared';

const DIVERGENCE_BY_ENUM: Record<PrismaDivergenceKind, DivergenceKind> = {
  NONE: 'none',
  EDITED: 'edited',
  ADDED: 'added',
  DELETED: 'deleted',
  BEHIND: 'behind',
};

export function toSyncedFileStateDto(
  row: SyncedFileState,
  writebackPr: WritebackPrRef | null = null,
): SyncedFileStateDto {
  return {
    fileId: row.fileId,
    bindingId: row.bindingId,
    repoPath: row.repoPath,
    tipSha: row.tipSha,
    divergence: DIVERGENCE_BY_ENUM[row.divergence],
    writebackPr,
  };
}
