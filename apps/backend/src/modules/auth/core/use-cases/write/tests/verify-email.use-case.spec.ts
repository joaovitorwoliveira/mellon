import { UnauthorizedException } from '@nestjs/common';
import type { User, VerificationToken } from '@prisma/client';

import { hashToken } from '../../../helpers/verification-token.helper';
import { verifyEmailUseCase, type VerifyEmailDeps } from '../verify-email.use-case';

const rawToken = 'raw-token';

const tokenRow: VerificationToken = {
  id: 'token-1',
  tokenHash: hashToken(rawToken),
  userId: 'user-1',
  purpose: 'EMAIL_VERIFY',
  payload: null,
  expiresAt: new Date('2026-12-31T00:00:00.000Z'),
  usedAt: null,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
};

const unverifiedUser: User = {
  id: 'user-1',
  email: 'a@b.com',
  passwordHash: 'hashed',
  emailVerifiedAt: null,
  name: null,
  avatarKey: null,
  role: 'USER',
  plan: 'FREE',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-02T00:00:00.000Z'),
};

const verifiedUser: User = {
  ...unverifiedUser,
  emailVerifiedAt: new Date('2026-01-03T00:00:00.000Z'),
};

function makeDeps(overrides: Partial<VerifyEmailDeps['repository']> = {}): VerifyEmailDeps {
  return {
    repository: {
      findVerificationTokenByHash: jest.fn().mockResolvedValue(tokenRow),
      findById: jest.fn().mockResolvedValue(unverifiedUser),
      markEmailVerified: jest.fn().mockResolvedValue(verifiedUser),
      markVerificationTokenUsed: jest.fn().mockResolvedValue(undefined),
      findOAuthProvidersByUserId: jest.fn().mockResolvedValue([]),
      ...overrides,
    },
    resolveAvatarUrl: jest.fn().mockResolvedValue(null),
  };
}

describe('verifyEmailUseCase', () => {
  it('marks the user verified, consumes the token and returns the user', async () => {
    const deps = makeDeps();

    const result = await verifyEmailUseCase(deps, rawToken);

    expect(deps.repository.findVerificationTokenByHash).toHaveBeenCalledWith(
      hashToken(rawToken),
      'EMAIL_VERIFY',
    );
    expect(deps.repository.markEmailVerified).toHaveBeenCalledWith('user-1');
    expect(deps.repository.markVerificationTokenUsed).toHaveBeenCalledWith('token-1');
    expect(result.emailVerified).toBe(true);
  });

  it('is idempotent for an already verified user', async () => {
    const deps = makeDeps({ findById: jest.fn().mockResolvedValue(verifiedUser) });

    const result = await verifyEmailUseCase(deps, rawToken);

    expect(deps.repository.markEmailVerified).not.toHaveBeenCalled();
    expect(result.emailVerified).toBe(true);
  });

  it('rejects an unknown or expired token', async () => {
    const deps = makeDeps({ findVerificationTokenByHash: jest.fn().mockResolvedValue(null) });

    await expect(verifyEmailUseCase(deps, rawToken)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects when the token user no longer exists', async () => {
    const deps = makeDeps({ findById: jest.fn().mockResolvedValue(null) });

    await expect(verifyEmailUseCase(deps, rawToken)).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
