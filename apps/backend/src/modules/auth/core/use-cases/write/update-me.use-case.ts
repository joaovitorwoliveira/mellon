import { UnauthorizedException } from '@nestjs/common';
import type { User } from '@prisma/client';

import type { AuthUser } from '@mellon/shared';

import type { StorageService } from '../../../../../storage/storage.service';
import type { UpdateProfileDto } from '../../../dtos/update-profile.dto';
import { toAuthUser } from '../../helpers/to-auth-user.helper';

export type UpdateMeDeps = {
  repository: {
    findById: (id: string) => Promise<User | null>;
    updateProfile: (
      id: string,
      data: { name?: string; avatarKey?: string | null },
    ) => Promise<User>;
  };
  resolveAvatarUrl: (key: string | null) => Promise<string | null>;
  storage?: Pick<StorageService, 'deleteObject'>;
  logDeleteFailure?: (key: string, error: unknown) => void;
};

export async function updateMeUseCase(
  deps: UpdateMeDeps,
  userId: string,
  input: UpdateProfileDto,
): Promise<AuthUser> {
  const existing = await deps.repository.findById(userId);
  if (!existing) {
    throw new UnauthorizedException('User no longer exists');
  }

  const data: { name?: string; avatarKey?: string | null } = {};
  if (input.name !== undefined) data.name = input.name.trim();
  if (input.avatarKey !== undefined) data.avatarKey = input.avatarKey;

  const avatarKey = existing.avatarKey;
  if (input.avatarKey === null && avatarKey && deps.storage) {
    await deps.storage.deleteObject(avatarKey).catch((error) => {
      deps.logDeleteFailure?.(avatarKey, error);
    });
  }

  const user = await deps.repository.updateProfile(userId, data);
  const avatarUrl = await deps.resolveAvatarUrl(user.avatarKey);
  return toAuthUser(user, avatarUrl);
}
