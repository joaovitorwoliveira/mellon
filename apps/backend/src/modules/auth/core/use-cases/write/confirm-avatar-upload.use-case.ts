import { BadRequestException } from '@nestjs/common';
import type { AuthUser } from '@mellon/shared';
import type { User } from '@prisma/client';
import type { StorageService } from '../../../../../storage/storage.service';
import { toAuthUser } from '../../helpers/to-auth-user.helper';
import type { ConfirmAvatarUploadDto } from '../../../dtos/avatar-upload.dto';

export type ConfirmAvatarUploadDeps = {
  repository: {
    findById: (id: string) => Promise<User | null>;
    updateProfile: (
      id: string,
      data: { avatarKey?: string | null },
    ) => Promise<User>;
  };
  storage: Pick<
    StorageService,
    | 'headObject'
    | 'deleteObject'
    | 'rejectInvalidObject'
    | 'createPresignedGetUrl'
  >;
  logDeleteFailure?: (key: string, error: unknown) => void;
};

export async function confirmAvatarUploadUseCase(
  deps: ConfirmAvatarUploadDeps,
  userId: string,
  input: ConfirmAvatarUploadDto,
): Promise<AuthUser> {
  const expectedPrefix = `avatars/${userId}/`;
  if (!input.key.startsWith(expectedPrefix)) {
    throw new BadRequestException('Invalid avatar key');
  }

  const head = await deps.storage.headObject(input.key);
  await deps.storage.rejectInvalidObject('AVATAR', input.key, head);

  const existing = await deps.repository.findById(userId);
  if (!existing) {
    throw new BadRequestException('User no longer exists');
  }

  const oldKey = existing.avatarKey;
  const user = await deps.repository.updateProfile(userId, {
    avatarKey: input.key,
  });

  if (oldKey && oldKey !== input.key) {
    await deps.storage.deleteObject(oldKey).catch((error) => {
      deps.logDeleteFailure?.(oldKey, error);
    });
  }

  const avatarUrl = await deps.storage.createPresignedGetUrl(input.key);
  return toAuthUser(user, avatarUrl);
}
