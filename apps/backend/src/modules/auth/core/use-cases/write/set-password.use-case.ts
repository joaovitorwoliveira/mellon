import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import type { AuthUser } from '@mellon/shared';
import type { OAuthProvider, User } from '@prisma/client';
import { toAuthUser } from '../../helpers/to-auth-user.helper';

export type SetPasswordDeps = {
  repository: {
    findById: (id: string) => Promise<User | null>;
    updatePasswordHash: (id: string, passwordHash: string) => Promise<User>;
    findOAuthProvidersByUserId: (userId: string) => Promise<OAuthProvider[]>;
  };
  verifyPassword: (plain: string, hash: string) => Promise<boolean>;
  hashPassword: (plain: string) => Promise<string>;
  resolveAvatarUrl: (key: string | null) => Promise<string | null>;
};

export type SetPasswordInput = {
  userId: string;
  currentPassword?: string;
  newPassword: string;
};

export async function setPasswordUseCase(
  deps: SetPasswordDeps,
  input: SetPasswordInput,
): Promise<AuthUser> {
  const user = await deps.repository.findById(input.userId);
  if (!user) {
    throw new UnauthorizedException('User no longer exists');
  }

  if (user.passwordHash) {
    if (!input.currentPassword) {
      throw new BadRequestException('Current password is required');
    }
    const valid = await deps.verifyPassword(
      input.currentPassword,
      user.passwordHash,
    );
    if (!valid) {
      throw new UnauthorizedException('Current password is incorrect');
    }
  }

  const passwordHash = await deps.hashPassword(input.newPassword);
  const updated = await deps.repository.updatePasswordHash(
    input.userId,
    passwordHash,
  );
  const [avatarUrl, oauthProviders] = await Promise.all([
    deps.resolveAvatarUrl(updated.avatarKey),
    deps.repository.findOAuthProvidersByUserId(updated.id),
  ]);
  return toAuthUser(updated, avatarUrl, oauthProviders);
}
