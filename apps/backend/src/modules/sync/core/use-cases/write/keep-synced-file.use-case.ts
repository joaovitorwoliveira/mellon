import { ConflictException, NotFoundException } from '@nestjs/common';
import type { DivergenceKind } from '@prisma/client';

import type { SyncedFileStateDto } from '@mellon/shared';

import type { SyncedFolderBindingRepositoryContract } from '../../../types';
import { toSyncedFileStateDto } from '../../helpers/to-synced-file-state-dto.helper';

const DIVERGENCE_BEHIND: DivergenceKind = 'BEHIND';
const DIVERGENCE_EDITED: DivergenceKind = 'EDITED';

export type KeepSyncedFileDeps = {
  repository: Pick<
    SyncedFolderBindingRepositoryContract,
    'findFileStateByFileId' | 'markFileStateDivergence'
  >;
};

export type KeepSyncedFileInput = {
  workspaceId: string;
  fileId: string;
};

export async function keepSyncedFileUseCase(
  deps: KeepSyncedFileDeps,
  input: KeepSyncedFileInput,
): Promise<SyncedFileStateDto> {
  const state = await deps.repository.findFileStateByFileId(input.workspaceId, input.fileId);
  if (!state) {
    throw new NotFoundException('Synced file state not found');
  }
  if (state.writebackPrId) {
    throw new ConflictException('This file is part of an open writeback pull request.');
  }
  if (state.divergence !== DIVERGENCE_BEHIND) {
    throw new ConflictException('Nothing to keep for this file.');
  }

  await deps.repository.markFileStateDivergence(input.fileId, DIVERGENCE_EDITED);

  return toSyncedFileStateDto({ ...state, divergence: DIVERGENCE_EDITED });
}
