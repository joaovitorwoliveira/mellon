import { ConflictException, UnauthorizedException } from '@nestjs/common';
import type { OAuthProvider, User, VerificationToken } from '@prisma/client';

import type { AuthUser } from '@mellon/shared';

import { toAuthUser } from '../../helpers/to-auth-user.helper';
import { hashToken } from '../../helpers/verification-token.helper';

export type ConfirmEmailChangeDeps = {
  repository: {
    findVerificationTokenByHash: (
      tokenHash: string,
      purpose: 'EMAIL_CHANGE',
    ) => Promise<VerificationToken | null>;
    findByEmail: (email: string) => Promise<User | null>;
    updateEmail: (id: string, email: string) => Promise<User>;
    markVerificationTokenUsed: (id: string) => Promise<void>;
    findOAuthProvidersByUserId: (userId: string) => Promise<OAuthProvider[]>;
  };
  resolveAvatarUrl: (key: string | null) => Promise<string | null>;
};

export async function confirmEmailChangeUseCase(
  deps: ConfirmEmailChangeDeps,
  token: string,
): Promise<AuthUser> {
  const record = await deps.repository.findVerificationTokenByHash(
    hashToken(token),
    'EMAIL_CHANGE',
  );
  if (!record?.payload) {
    throw new UnauthorizedException('Invalid or expired verification link');
  }

  const newEmail = record.payload.toLowerCase();
  const taken = await deps.repository.findByEmail(newEmail);
  if (taken && taken.id !== record.userId) {
    throw new ConflictException('Email already in use');
  }

  const user = await deps.repository.updateEmail(record.userId, newEmail);
  await deps.repository.markVerificationTokenUsed(record.id);
  const [avatarUrl, oauthProviders] = await Promise.all([
    deps.resolveAvatarUrl(user.avatarKey),
    deps.repository.findOAuthProvidersByUserId(user.id),
  ]);
  return toAuthUser(user, avatarUrl, oauthProviders);
}
