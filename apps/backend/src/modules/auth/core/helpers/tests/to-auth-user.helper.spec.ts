import type { User } from '@prisma/client';

import { toAuthUser } from '../to-auth-user.helper';

describe('toAuthUser', () => {
  it('serializes dates to ISO and drops the password hash', () => {
    const row: User = {
      id: 'user-1',
      email: 'a@b.com',
      passwordHash: 'secret',
      emailVerifiedAt: null,
      name: null,
      avatarKey: 'avatars/user-1/photo.png',
      role: 'USER',
      plan: 'FREE',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-02T00:00:00.000Z'),
    };

    expect(toAuthUser(row, 'https://storage.example/photo.png')).toEqual({
      id: 'user-1',
      email: 'a@b.com',
      name: null,
      avatarUrl: 'https://storage.example/photo.png',
      role: 'USER',
      plan: 'FREE',
      hasPassword: true,
      emailVerified: false,
      oauthProviders: [],
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    });
  });
});
