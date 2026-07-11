import { ConflictException } from '@nestjs/common';
import type { User } from '@prisma/client';

import type { Locale } from '@mellon/shared';

import type { RegisterDto } from '../../../../dtos/register.dto';
import { registerUseCase, type RegisterDeps } from '../register.use-case';

const locale: Locale = 'en';

const userRow: User = {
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

const input: RegisterDto = { email: 'a@b.com', password: 'plaintext1' };

function makeDeps(overrides: Partial<RegisterDeps> = {}): RegisterDeps {
  return {
    repository: {
      findByEmail: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue(userRow),
      createVerificationToken: jest.fn().mockResolvedValue({}),
    },
    hashPassword: jest.fn().mockResolvedValue('hashed'),
    signToken: jest.fn().mockReturnValue('jwt-token'),
    resolveAvatarUrl: jest.fn().mockResolvedValue(null),
    sendMail: jest.fn().mockResolvedValue(undefined),
    frontendUrl: 'https://app.example',
    logMailFailure: jest.fn(),
    ...overrides,
  };
}

describe('registerUseCase', () => {
  it('hashes the password, creates the user and returns a token', async () => {
    const deps = makeDeps();

    const result = await registerUseCase(deps, input, locale);

    expect(deps.hashPassword).toHaveBeenCalledWith('plaintext1');
    expect(deps.repository.create).toHaveBeenCalledWith({
      email: 'a@b.com',
      passwordHash: 'hashed',
      name: null,
    });
    expect(deps.signToken).toHaveBeenCalledWith({
      sub: 'user-1',
      email: 'a@b.com',
    });
    expect(result).toEqual({
      accessToken: 'jwt-token',
      user: {
        id: 'user-1',
        email: 'a@b.com',
        name: null,
        avatarUrl: null,
        role: 'USER',
        plan: 'FREE',
        hasPassword: true,
        emailVerified: false,
        oauthProviders: [],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-02T00:00:00.000Z',
      },
    });
  });

  it('passes the trimmed optional name through to the repository', async () => {
    const deps = makeDeps();

    await registerUseCase(deps, { ...input, name: '  Ada Lovelace  ' }, locale);

    expect(deps.repository.create).toHaveBeenCalledWith({
      email: 'a@b.com',
      passwordHash: 'hashed',
      name: 'Ada Lovelace',
    });
  });

  it('stores an EMAIL_VERIFY token and sends the welcome email with the link', async () => {
    const deps = makeDeps();

    await registerUseCase(deps, input, locale);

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

  it('still registers when the welcome email fails, logging the failure', async () => {
    const deps = makeDeps({
      sendMail: jest.fn().mockRejectedValue(new Error('brevo down')),
    });

    const result = await registerUseCase(deps, input, locale);

    expect(result.accessToken).toBe('jwt-token');
    expect(deps.logMailFailure).toHaveBeenCalled();
  });

  it('rejects a duplicate email and never creates', async () => {
    const create = jest.fn();
    const deps = makeDeps({
      repository: {
        findByEmail: jest.fn().mockResolvedValue(userRow),
        create,
        createVerificationToken: jest.fn(),
      },
    });

    await expect(registerUseCase(deps, input, locale)).rejects.toBeInstanceOf(ConflictException);
    expect(create).not.toHaveBeenCalled();
  });
});
