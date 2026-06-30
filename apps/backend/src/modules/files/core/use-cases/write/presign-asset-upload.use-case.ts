import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { PresignAssetUploadResponse } from '@mellon/shared';
import { buildCanvasAssetKey } from '../../../../../storage/core/helpers/object-key.helper';
import type { StorageService } from '../../../../../storage/storage.service';
import type { FileRepositoryContract } from '../../../types';
import type { PresignAssetUploadDto } from '../../../dtos/asset-upload.dto';

export type PresignAssetUploadDeps = {
  repository: Pick<FileRepositoryContract, 'findById'>;
  storage: Pick<StorageService, 'createPresignedPutUrl'>;
  buildCanvasAssetKey?: typeof buildCanvasAssetKey;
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
  const file = await deps.repository.findById(
    input.workspaceId,
    input.mellonFileId,
  );
  if (!file) {
    throw new NotFoundException('File not found');
  }
  if (file.type !== 'CANVAS') {
    throw new BadRequestException('File is not a canvas');
  }

  const buildKey = deps.buildCanvasAssetKey ?? buildCanvasAssetKey;
  const key = buildKey(
    input.workspaceId,
    input.mellonFileId,
    input.body.excalidrawFileId,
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
    excalidrawFileId: input.body.excalidrawFileId,
  };
}
