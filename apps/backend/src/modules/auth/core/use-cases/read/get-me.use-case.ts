import { UnauthorizedException } from '@nestjs/common';
import type { AuthUser } from '@mellon/shared';
import type { User } from '@prisma/client';
import { toAuthUser } from '../../helpers/to-auth-user.helper';

export type GetMeDeps = {
  repository: { findById: (id: string) => Promise<User | null> };
};

export async function getMeUseCase(
  deps: GetMeDeps,
  userId: string,
): Promise<AuthUser> {
  const user = await deps.repository.findById(userId);
  if (!user) {
    throw new UnauthorizedException('User no longer exists');
  }
  return toAuthUser(user);
}
