import type {
  ConfirmAssetUploadRequest,
  PresignAssetUploadRequest,
} from '@mellon/shared';
import { IsInt, IsString, Max, Min } from 'class-validator';

import { CANVAS_FILE_MAX_BYTES } from '../../../storage/core/helpers/mime-allowlist.helper';

export class PresignAssetUploadDto implements PresignAssetUploadRequest {
  @IsString()
  contentType!: string;

  @IsInt()
  @Min(1)
  @Max(CANVAS_FILE_MAX_BYTES)
  contentLength!: number;

  @IsString()
  excalidrawFileId!: string;
}

export class ConfirmAssetUploadDto implements ConfirmAssetUploadRequest {
  @IsString()
  key!: string;

  @IsString()
  excalidrawFileId!: string;

  @IsString()
  mimeType!: string;
}
