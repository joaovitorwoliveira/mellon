import { UnauthorizedException } from '@nestjs/common';
import type { User } from '@prisma/client';
import { getMeUseCase, type GetMeDeps } from '../get-me.use-case';

const userRow: User = {
  id: 'user-1',
  email: 'a@b.com',
  passwordHash: 'hashed',
  emailVerifiedAt: null,
  name: null,
  avatarKey: 'avatars/user-1/photo.png',
  role: 'USER',
  plan: 'FREE',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-02T00:00:00.000Z'),
};

describe('getMeUseCase', () => {
  it('maps the user to the wire contract without the password hash', async () => {
    const deps: GetMeDeps = {
      repository: {
        findById: jest.fn().mockResolvedValue(userRow),
        findOAuthProvidersByUserId: jest.fn().mockResolvedValue(['GITHUB']),
      },
      resolveAvatarUrl: jest
        .fn()
        .mockResolvedValue('https://storage.example/photo.png'),
    };

    const result = await getMeUseCase(deps, 'user-1');

    expect(result).toEqual({
      id: 'user-1',
      email: 'a@b.com',
      name: null,
      avatarUrl: 'https://storage.example/photo.png',
      role: 'USER',
      plan: 'FREE',
      hasPassword: true,
      oauthProviders: ['GITHUB'],
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    });
    expect(result).not.toHaveProperty('passwordHash');
  });

  it('rejects when the user no longer exists', async () => {
    const deps: GetMeDeps = {
      repository: {
        findById: jest.fn().mockResolvedValue(null),
        findOAuthProvidersByUserId: jest.fn(),
      },
      resolveAvatarUrl: jest.fn(),
    };

    await expect(getMeUseCase(deps, 'gone')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
