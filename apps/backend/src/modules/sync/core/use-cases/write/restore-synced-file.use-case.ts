import { ConflictException, NotFoundException } from '@nestjs/common';
import type { DivergenceKind } from '@prisma/client';

import type { SyncedFileStateDto } from '@mellon/shared';

import type { SyncedFolderBindingRepositoryContract } from '../../../types';
import { toSyncedFileStateDto } from '../../helpers/to-synced-file-state-dto.helper';

const DIVERGENCE_DELETED: DivergenceKind = 'DELETED';
const DIVERGENCE_NONE: DivergenceKind = 'NONE';

export type RestoreSyncedFileDeps = {
  repository: Pick<
    SyncedFolderBindingRepositoryContract,
    'findFileStateByFileId' | 'markFileStateDivergence'
  >;
};

export type RestoreSyncedFileInput = {
  workspaceId: string;
  fileId: string;
};

export async function restoreSyncedFileUseCase(
  deps: RestoreSyncedFileDeps,
  input: RestoreSyncedFileInput,
): Promise<SyncedFileStateDto> {
  const state = await deps.repository.findFileStateByFileId(input.workspaceId, input.fileId);
  if (!state) {
    throw new NotFoundException('Synced file state not found');
  }
  if (state.writebackPrId) {
    throw new ConflictException('This file is part of an open writeback pull request.');
  }
  if (state.divergence !== DIVERGENCE_DELETED) {
    throw new ConflictException('Nothing to restore for this file.');
  }

  await deps.repository.markFileStateDivergence(input.fileId, DIVERGENCE_NONE);

  return toSyncedFileStateDto({ ...state, divergence: DIVERGENCE_NONE });
}
