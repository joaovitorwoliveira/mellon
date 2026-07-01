import { UnauthorizedException } from '@nestjs/common';
import type { AuthResponse } from '@mellon/shared';
import type { User } from '@prisma/client';
import type { LoginDto } from '../../../dtos/login.dto';
import type { SignToken } from '../../../types';
import { toAuthUser } from '../../helpers/to-auth-user.helper';

export type LoginDeps = {
  repository: { findByEmail: (email: string) => Promise<User | null> };
  verifyPassword: (plain: string, hash: string) => Promise<boolean>;
  signToken: SignToken;
  resolveAvatarUrl: (key: string | null) => Promise<string | null>;
};

const INVALID_CREDENTIALS = 'Invalid email or password';
const GITHUB_ONLY_LOGIN = 'This account uses GitHub sign-in';

export async function loginUseCase(
  deps: LoginDeps,
  input: LoginDto,
): Promise<AuthResponse> {
  const user = await deps.repository.findByEmail(input.email);
  if (!user) {
    throw new UnauthorizedException(INVALID_CREDENTIALS);
  }

  if (!user.passwordHash) {
    throw new UnauthorizedException(GITHUB_ONLY_LOGIN);
  }

  const passwordMatches = await deps.verifyPassword(
    input.password,
    user.passwordHash,
  );
  if (!passwordMatches) {
    throw new UnauthorizedException(INVALID_CREDENTIALS);
  }

  const accessToken = deps.signToken({ sub: user.id, email: user.email });
  const avatarUrl = await deps.resolveAvatarUrl(user.avatarKey);
  return { accessToken, user: toAuthUser(user, avatarUrl) };
}
