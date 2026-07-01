import { UnauthorizedException } from '@nestjs/common';
import type { AuthUser } from '@mellon/shared';
import type { OAuthProvider, User } from '@prisma/client';
import { toAuthUser } from '../../helpers/to-auth-user.helper';

export type GetMeDeps = {
  repository: {
    findById: (id: string) => Promise<User | null>;
    findOAuthProvidersByUserId: (userId: string) => Promise<OAuthProvider[]>;
  };
  resolveAvatarUrl: (key: string | null) => Promise<string | null>;
};

export async function getMeUseCase(
  deps: GetMeDeps,
  userId: string,
): Promise<AuthUser> {
  const user = await deps.repository.findById(userId);
  if (!user) {
    throw new UnauthorizedException('User no longer exists');
  }
  const [avatarUrl, oauthProviders] = await Promise.all([
    deps.resolveAvatarUrl(user.avatarKey),
    deps.repository.findOAuthProvidersByUserId(userId),
  ]);
  return toAuthUser(user, avatarUrl, oauthProviders);
}
