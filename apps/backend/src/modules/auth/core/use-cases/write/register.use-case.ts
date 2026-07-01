import { ConflictException } from '@nestjs/common';
import type { User } from '@prisma/client';

import type { AuthResponse } from '@mellon/shared';

import type { RegisterDto } from '../../../dtos/register.dto';
import type { SignToken } from '../../../types';
import { toAuthUser } from '../../helpers/to-auth-user.helper';

export type RegisterDeps = {
  repository: {
    findByEmail: (email: string) => Promise<User | null>;
    create: (input: { email: string; passwordHash: string }) => Promise<User>;
  };
  hashPassword: (plain: string) => Promise<string>;
  signToken: SignToken;
  resolveAvatarUrl: (key: string | null) => Promise<string | null>;
};

export async function registerUseCase(
  deps: RegisterDeps,
  input: RegisterDto,
): Promise<AuthResponse> {
  const existing = await deps.repository.findByEmail(input.email);
  if (existing) {
    throw new ConflictException('Email already registered');
  }

  const passwordHash = await deps.hashPassword(input.password);
  const user = await deps.repository.create({
    email: input.email,
    passwordHash,
  });
  const accessToken = deps.signToken({ sub: user.id, email: user.email });
  const avatarUrl = await deps.resolveAvatarUrl(user.avatarKey);

  return { accessToken, user: toAuthUser(user, avatarUrl) };
}
