import type { User } from '@prisma/client';

import type { Locale } from '@mellon/shared';

import {
  resendVerificationEmailUseCase,
  type ResendVerificationEmailDeps,
} from '../resend-verification-email.use-case';

const locale: Locale = 'en';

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

function makeDeps(
  overrides: Partial<ResendVerificationEmailDeps> = {},
): ResendVerificationEmailDeps {
  return {
    repository: {
      findById: jest.fn().mockResolvedValue(unverifiedUser),
      createVerificationToken: jest.fn().mockResolvedValue({}),
    },
    sendMail: jest.fn().mockResolvedValue(undefined),
    frontendUrl: 'https://app.example',
    ...overrides,
  };
}

describe('resendVerificationEmailUseCase', () => {
  it('creates a fresh token and emails the verification link', async () => {
    const deps = makeDeps();

    await resendVerificationEmailUseCase(deps, 'user-1', locale);

    expect(deps.repository.createVerificationToken).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'user-1', purpose: 'EMAIL_VERIFY' }),
    );
    expect(deps.sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'a@b.com',
        debugPayload: expect.stringContaining('https://app.example/verify-email?token=') as string,
      }),
    );
  });

  it('does nothing for an already verified user', async () => {
    const deps = makeDeps({
      repository: {
        findById: jest.fn().mockResolvedValue({ ...unverifiedUser, emailVerifiedAt: new Date() }),
        createVerificationToken: jest.fn(),
      },
    });

    await resendVerificationEmailUseCase(deps, 'user-1', locale);

    expect(deps.repository.createVerificationToken).not.toHaveBeenCalled();
    expect(deps.sendMail).not.toHaveBeenCalled();
  });

  it('does nothing for an unknown user', async () => {
    const deps = makeDeps({
      repository: {
        findById: jest.fn().mockResolvedValue(null),
        createVerificationToken: jest.fn(),
      },
    });

    await resendVerificationEmailUseCase(deps, 'user-1', locale);

    expect(deps.sendMail).not.toHaveBeenCalled();
  });
});
