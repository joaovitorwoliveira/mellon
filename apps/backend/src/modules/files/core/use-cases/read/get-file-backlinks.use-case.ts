import { NotFoundException } from '@nestjs/common';

import type { FileBacklinkDto } from '@mellon/shared';

import type { FileRepositoryContract } from '../../../types';
import { toFileBacklinkDto } from '../../helpers/to-file-backlink-dto.helper';

export type GetFileBacklinksDeps = {
  repository: Pick<FileRepositoryContract, 'findById' | 'findBacklinkSources'>;
};

export type GetFileBacklinksInput = {
  workspaceId: string;
  id: string;
};

export async function getFileBacklinksUseCase(
  deps: GetFileBacklinksDeps,
  input: GetFileBacklinksInput,
): Promise<FileBacklinkDto[]> {
  const file = await deps.repository.findById(input.workspaceId, input.id);
  if (!file) {
    throw new NotFoundException('File not found');
  }

  const sources = await deps.repository.findBacklinkSources(input.workspaceId, input.id);
  return sources.map(toFileBacklinkDto);
}
