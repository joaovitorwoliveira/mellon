import { UnauthorizedException } from '@nestjs/common';
import type { User } from '@prisma/client';
import type { LoginDto } from '../../../../dtos/login.dto';
import { loginUseCase, type LoginDeps } from '../login.use-case';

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

const input: LoginDto = { email: 'a@b.com', password: 'plaintext1' };

function makeDeps(overrides: Partial<LoginDeps> = {}): LoginDeps {
  return {
    repository: { findByEmail: jest.fn().mockResolvedValue(userRow) },
    verifyPassword: jest.fn().mockResolvedValue(true),
    signToken: jest.fn().mockReturnValue('jwt-token'),
    resolveAvatarUrl: jest.fn().mockResolvedValue(null),
    ...overrides,
  };
}

describe('loginUseCase', () => {
  it('returns a token when credentials match', async () => {
    const deps = makeDeps();

    const result = await loginUseCase(deps, input);

    expect(deps.verifyPassword).toHaveBeenCalledWith('plaintext1', 'hashed');
    expect(result.accessToken).toBe('jwt-token');
    expect(result.user.id).toBe('user-1');
  });

  it('rejects an unknown email without checking a password', async () => {
    const verifyPassword = jest.fn();
    const deps = makeDeps({
      repository: { findByEmail: jest.fn().mockResolvedValue(null) },
      verifyPassword,
    });

    await expect(loginUseCase(deps, input)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(verifyPassword).not.toHaveBeenCalled();
  });

  it('rejects a wrong password', async () => {
    const deps = makeDeps({
      verifyPassword: jest.fn().mockResolvedValue(false),
    });

    await expect(loginUseCase(deps, input)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
