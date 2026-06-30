import type {
  ConfirmAvatarUploadRequest,
  PresignAvatarUploadRequest,
} from '@mellon/shared';
import { IsInt, IsString, Max, Min } from 'class-validator';

import { AVATAR_MAX_BYTES } from '../../../storage/core/helpers/mime-allowlist.helper';

export class PresignAvatarUploadDto implements PresignAvatarUploadRequest {
  @IsString()
  contentType!: string;

  @IsInt()
  @Min(1)
  @Max(AVATAR_MAX_BYTES)
  contentLength!: number;
}

export class ConfirmAvatarUploadDto implements ConfirmAvatarUploadRequest {
  @IsString()
  key!: string;
}
