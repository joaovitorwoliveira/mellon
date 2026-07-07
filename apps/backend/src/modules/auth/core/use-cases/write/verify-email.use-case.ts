import { UnauthorizedException } from '@nestjs/common';
import type { OAuthProvider, User, VerificationToken } from '@prisma/client';

import type { AuthUser } from '@mellon/shared';

import { toAuthUser } from '../../helpers/to-auth-user.helper';
import { hashToken } from '../../helpers/verification-token.helper';

export type VerifyEmailDeps = {
  repository: {
    findVerificationTokenByHash: (
      tokenHash: string,
      purpose: 'EMAIL_VERIFY',
    ) => Promise<VerificationToken | null>;
    findById: (id: string) => Promise<User | null>;
    markEmailVerified: (id: string) => Promise<User>;
    markVerificationTokenUsed: (id: string) => Promise<void>;
    findOAuthProvidersByUserId: (userId: string) => Promise<OAuthProvider[]>;
  };
  resolveAvatarUrl: (key: string | null) => Promise<string | null>;
};

export async function verifyEmailUseCase(deps: VerifyEmailDeps, token: string): Promise<AuthUser> {
  const record = await deps.repository.findVerificationTokenByHash(
    hashToken(token),
    'EMAIL_VERIFY',
  );
  if (!record) {
    throw new UnauthorizedException('Invalid or expired verification link');
  }

  const existing = await deps.repository.findById(record.userId);
  if (!existing) {
    throw new UnauthorizedException('Invalid or expired verification link');
  }

  const user = existing.emailVerifiedAt
    ? existing
    : await deps.repository.markEmailVerified(record.userId);
  await deps.repository.markVerificationTokenUsed(record.id);

  const [avatarUrl, oauthProviders] = await Promise.all([
    deps.resolveAvatarUrl(user.avatarKey),
    deps.repository.findOAuthProvidersByUserId(user.id),
  ]);
  return toAuthUser(user, avatarUrl, oauthProviders);
}
