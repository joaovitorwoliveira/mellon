import { BadRequestException, NotFoundException } from '@nestjs/common';

import type { ConfirmAssetUploadResponse } from '@mellon/shared';

import type { StorageService } from '../../../../../storage/storage.service';
import type { ConfirmAssetUploadDto } from '../../../dtos/asset-upload.dto';
import type { FileRepositoryContract } from '../../../types';

export type ConfirmAssetUploadDeps = {
  repository: Pick<FileRepositoryContract, 'findById'>;
  storage: Pick<
    StorageService,
    'headObject' | 'deleteObject' | 'rejectInvalidObject' | 'createPresignedGetUrl'
  >;
};

export type ConfirmAssetUploadInput = {
  workspaceId: string;
  mellonFileId: string;
  body: ConfirmAssetUploadDto;
};

export async function confirmAssetUploadUseCase(
  deps: ConfirmAssetUploadDeps,
  input: ConfirmAssetUploadInput,
): Promise<ConfirmAssetUploadResponse> {
  const file = await deps.repository.findById(input.workspaceId, input.mellonFileId);
  if (!file) {
    throw new NotFoundException('File not found');
  }
  if (file.type !== 'CANVAS' && file.type !== 'NOTE') {
    throw new BadRequestException('File type does not support asset uploads');
  }

  const expectedPrefix = `workspaces/${input.workspaceId}/files/${input.mellonFileId}/`;
  if (!input.body.key.startsWith(expectedPrefix)) {
    throw new BadRequestException('Invalid asset key');
  }

  const head = await deps.storage.headObject(input.body.key);
  await deps.storage.rejectInvalidObject('CANVAS_FILE', input.body.key, head);

  const url = await deps.storage.createPresignedGetUrl(input.body.key);
  return {
    id: input.body.assetId,
    mimeType: input.body.mimeType,
    key: input.body.key,
    url,
  };
}
