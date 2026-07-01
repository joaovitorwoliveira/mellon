import { ConflictException } from '@nestjs/common';
import type { User } from '@prisma/client';
import type { RegisterDto } from '../../../../dtos/register.dto';
import { registerUseCase, type RegisterDeps } from '../register.use-case';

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
    },
    hashPassword: jest.fn().mockResolvedValue('hashed'),
    signToken: jest.fn().mockReturnValue('jwt-token'),
    resolveAvatarUrl: jest.fn().mockResolvedValue(null),
    ...overrides,
  };
}

describe('registerUseCase', () => {
  it('hashes the password, creates the user and returns a token', async () => {
    const deps = makeDeps();

    const result = await registerUseCase(deps, input);

    expect(deps.hashPassword).toHaveBeenCalledWith('plaintext1');
    expect(deps.repository.create).toHaveBeenCalledWith({
      email: 'a@b.com',
      passwordHash: 'hashed',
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
        oauthProviders: [],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-02T00:00:00.000Z',
      },
    });
  });

  it('rejects a duplicate email and never creates', async () => {
    const create = jest.fn();
    const deps = makeDeps({
      repository: {
        findByEmail: jest.fn().mockResolvedValue(userRow),
        create,
      },
    });

    await expect(registerUseCase(deps, input)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(create).not.toHaveBeenCalled();
  });
});
