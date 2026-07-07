import type { PresignAvatarUploadResponse } from '@mellon/shared';

import { buildAvatarKey } from '../../../../../storage/core/helpers/object-key.helper';
import type { StorageService } from '../../../../../storage/storage.service';
import type { PresignAvatarUploadDto } from '../../../dtos/avatar-upload.dto';

export type PresignAvatarUploadDeps = {
  storage: Pick<StorageService, 'createPresignedPutUrl'>;
  buildAvatarKey?: typeof buildAvatarKey;
};

export async function presignAvatarUploadUseCase(
  deps: PresignAvatarUploadDeps,
  userId: string,
  input: PresignAvatarUploadDto,
): Promise<PresignAvatarUploadResponse> {
  const buildKey = deps.buildAvatarKey ?? buildAvatarKey;
  const key = buildKey(userId, input.contentType);
  const presigned = await deps.storage.createPresignedPutUrl({
    scope: 'AVATAR',
    key,
    contentType: input.contentType,
    contentLength: input.contentLength,
  });
  return { ...presigned, key };
}
