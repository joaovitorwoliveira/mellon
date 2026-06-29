import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { User } from '@prisma/client';
import { AuthRepository } from './auth.repository';
import { AuthService } from './auth.service';

/**
 * Exercises the service wired to its real use-cases, with the repository and
 * JwtService mocked. Verifies the method-to-use-case delegation end to end.
 */
describe('AuthService', () => {
  const userRow: User = {
    id: 'user-1',
    email: 'a@b.com',
    passwordHash: '$2b$12$abcdefghijklmnopqrstuv', // not a real verify target here
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-02T00:00:00.000Z'),
  };

  function makeService(repo: Partial<AuthRepository>) {
    const jwt = {
      sign: jest.fn().mockReturnValue('jwt-token'),
    } as unknown as JwtService;
    return new AuthService(repo as AuthRepository, jwt);
  }

  it('register delegates to the register use-case', async () => {
    const service = makeService({
      findByEmail: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue(userRow),
    });

    const result = await service.register({
      email: 'a@b.com',
      password: 'plaintext1',
    });

    expect(result.accessToken).toBe('jwt-token');
    expect(result.user.email).toBe('a@b.com');
  });

  it('register surfaces the conflict from the use-case', async () => {
    const service = makeService({
      findByEmail: jest.fn().mockResolvedValue(userRow),
    });

    await expect(
      service.register({ email: 'a@b.com', password: 'plaintext1' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('getMe rejects a vanished user', async () => {
    const service = makeService({
      findById: jest.fn().mockResolvedValue(null),
    });

    await expect(service.getMe('gone')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
