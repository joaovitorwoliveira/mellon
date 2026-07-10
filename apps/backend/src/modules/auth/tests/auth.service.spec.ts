import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { User } from '@prisma/client';

import type { Locale } from '@mellon/shared';

import { MailService } from '../../../mail/mail.service';
import { StorageService } from '../../../storage/storage.service';
import { AuthRepository } from '../auth.repository';
import { AuthService } from '../auth.service';

describe('AuthService', () => {
  const userRow: User = {
    id: 'user-1',
    email: 'a@b.com',
    passwordHash: '$2b$12$abcdefghijklmnopqrstuv',
    emailVerifiedAt: null,
    name: null,
    avatarKey: null,
    role: 'USER',
    plan: 'FREE',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-02T00:00:00.000Z'),
  };

  function makeService(repo: Partial<AuthRepository>) {
    const jwt = {
      sign: jest.fn().mockReturnValue('jwt-token'),
    } as unknown as JwtService;
    const storage = {
      createPresignedGetUrl: jest.fn().mockResolvedValue(null),
      createPresignedPutUrl: jest.fn(),
      headObject: jest.fn(),
      deleteObject: jest.fn(),
      rejectInvalidObject: jest.fn(),
    } as unknown as StorageService;
    const mail = {
      send: jest.fn(),
    } as unknown as MailService;
    const config = {
      get: jest.fn((key: string) => {
        const values: Record<string, string> = {
          FRONTEND_URL: 'http://localhost:5173',
          JWT_SECRET: 'test-secret',
          GITHUB_CLIENT_ID: 'github-id',
          GITHUB_CLIENT_SECRET: 'github-secret',
          PORT: '3000',
        };
        return values[key];
      }),
    } as unknown as ConfigService;
    return new AuthService(repo as AuthRepository, jwt, storage, mail, config);
  }

  const locale: Locale = 'en';

  it('register delegates to the register use-case', async () => {
    const service = makeService({
      findByEmail: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue(userRow),
      createVerificationToken: jest.fn().mockResolvedValue({}),
    });

    const result = await service.register(
      {
        email: 'a@b.com',
        password: 'plaintext1',
      },
      locale,
    );

    expect(result.accessToken).toBe('jwt-token');
    expect(result.user.email).toBe('a@b.com');
  });

  it('register surfaces the conflict from the use-case', async () => {
    const service = makeService({
      findByEmail: jest.fn().mockResolvedValue(userRow),
    });

    await expect(
      service.register({ email: 'a@b.com', password: 'plaintext1' }, locale),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('getMe rejects a vanished user', async () => {
    const service = makeService({
      findById: jest.fn().mockResolvedValue(null),
    });

    await expect(service.getMe('gone')).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
