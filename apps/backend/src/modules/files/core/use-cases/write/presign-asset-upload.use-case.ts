import { BadRequestException, NotFoundException } from '@nestjs/common';

import type { PresignAssetUploadResponse } from '@mellon/shared';

import { buildFileAssetKey } from '../../../../../storage/core/helpers/object-key.helper';
import type { StorageService } from '../../../../../storage/storage.service';
import type { PresignAssetUploadDto } from '../../../dtos/asset-upload.dto';
import type { FileRepositoryContract } from '../../../types';

export type PresignAssetUploadDeps = {
  repository: Pick<FileRepositoryContract, 'findById'>;
  storage: Pick<StorageService, 'createPresignedPutUrl'>;
  buildFileAssetKey?: typeof buildFileAssetKey;
};

export type PresignAssetUploadInput = {
  workspaceId: string;
  mellonFileId: string;
  body: PresignAssetUploadDto;
};

export async function presignAssetUploadUseCase(
  deps: PresignAssetUploadDeps,
  input: PresignAssetUploadInput,
): Promise<PresignAssetUploadResponse> {
  const file = await deps.repository.findById(input.workspaceId, input.mellonFileId);
  if (!file) {
    throw new NotFoundException('File not found');
  }
  if (file.type !== 'CANVAS' && file.type !== 'NOTE') {
    throw new BadRequestException('File type does not support asset uploads');
  }

  const buildKey = deps.buildFileAssetKey ?? buildFileAssetKey;
  const key = buildKey(
    input.workspaceId,
    input.mellonFileId,
    input.body.assetId,
    input.body.contentType,
  );

  const presigned = await deps.storage.createPresignedPutUrl({
    scope: 'CANVAS_FILE',
    key,
    contentType: input.body.contentType,
    contentLength: input.body.contentLength,
  });

  return {
    ...presigned,
    key,
    assetId: input.body.assetId,
  };
}
