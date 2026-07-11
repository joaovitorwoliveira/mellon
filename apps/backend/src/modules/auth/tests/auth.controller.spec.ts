import type { AuthResponse, AuthUser, Locale } from '@mellon/shared';

import { AuthController } from '../auth.controller';
import type { AuthService } from '../auth.service';
import type { AuthenticatedUser } from '../types';

describe('AuthController', () => {
  const authResponse: AuthResponse = {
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
  };

  function makeController(service: Partial<AuthService>) {
    return new AuthController(service as AuthService);
  }

  it('register forwards the dto and locale to the service', async () => {
    const register = jest.fn().mockResolvedValue(authResponse);
    const controller = makeController({ register });
    const dto = { email: 'a@b.com', password: 'plaintext1' };
    const locale: Locale = 'pt-BR';

    await expect(controller.register(dto, locale)).resolves.toBe(authResponse);
    expect(register).toHaveBeenCalledWith(dto, locale);
  });

  it('me passes the authenticated user id to the service', async () => {
    const me: AuthUser = authResponse.user;
    const getMe = jest.fn().mockResolvedValue(me);
    const controller = makeController({ getMe });
    const user: AuthenticatedUser = { userId: 'user-1', email: 'a@b.com' };

    await expect(controller.me(user)).resolves.toBe(me);
    expect(getMe).toHaveBeenCalledWith('user-1');
  });

  it('updateMe forwards the dto to the service', async () => {
    const updated: AuthUser = { ...authResponse.user, name: 'Test' };
    const updateMe = jest.fn().mockResolvedValue(updated);
    const controller = makeController({ updateMe });
    const user: AuthenticatedUser = { userId: 'user-1', email: 'a@b.com' };
    const dto = { name: 'Test' };

    await expect(controller.updateMe(user, dto)).resolves.toBe(updated);
    expect(updateMe).toHaveBeenCalledWith('user-1', dto);
  });
});
