import { UnauthorizedException } from '@nestjs/common';
import type { AuthUser } from '@mellon/shared';
import type { User } from '@prisma/client';
import { toAuthUser } from '../../helpers/to-auth-user.helper';
import type { UpdateProfileDto } from '../../../dtos/update-profile.dto';

export type UpdateMeDeps = {
  repository: {
    findById: (id: string) => Promise<User | null>;
    updateProfile: (
      id: string,
      data: { name?: string; avatarUrl?: string | null },
    ) => Promise<User>;
  };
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

  const data: { name?: string; avatarUrl?: string | null } = {};
  if (input.name !== undefined) data.name = input.name.trim();
  if (input.avatarUrl !== undefined) data.avatarUrl = input.avatarUrl;

  const user = await deps.repository.updateProfile(userId, data);
  return toAuthUser(user);
}
