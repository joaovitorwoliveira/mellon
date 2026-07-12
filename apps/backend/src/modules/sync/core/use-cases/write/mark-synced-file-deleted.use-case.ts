import { ConflictException, NotFoundException } from '@nestjs/common';
import type { DivergenceKind } from '@prisma/client';

import type { SyncedFileStateDto } from '@mellon/shared';

import type { SyncedFolderBindingRepositoryContract } from '../../../types';
import { toSyncedFileStateDto } from '../../helpers/to-synced-file-state-dto.helper';

const DIVERGENCE_DELETED: DivergenceKind = 'DELETED';
const EMPTY_TIP_SHA = '';

export type MarkSyncedFileDeletedDeps = {
  repository: Pick<
    SyncedFolderBindingRepositoryContract,
    'findFileStateByFileId' | 'markFileStateDivergence'
  >;
};

export type MarkSyncedFileDeletedInput = {
  workspaceId: string;
  fileId: string;
};

export async function markSyncedFileDeletedUseCase(
  deps: MarkSyncedFileDeletedDeps,
  input: MarkSyncedFileDeletedInput,
): Promise<SyncedFileStateDto> {
  const state = await deps.repository.findFileStateByFileId(input.workspaceId, input.fileId);
  if (!state) {
    throw new NotFoundException('Synced file state not found');
  }
  if (state.writebackPrId) {
    throw new ConflictException('This file is part of an open writeback pull request.');
  }
  if (state.tipSha === EMPTY_TIP_SHA) {
    throw new ConflictException('File is not tip-backed; use the normal delete instead.');
  }

  await deps.repository.markFileStateDivergence(input.fileId, DIVERGENCE_DELETED);

  return toSyncedFileStateDto({ ...state, divergence: DIVERGENCE_DELETED });
}
