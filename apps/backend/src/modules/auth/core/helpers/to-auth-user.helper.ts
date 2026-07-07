import type { User } from '@prisma/client';

import type { AuthUser, OAuthProvider } from '@mellon/shared';

export function toAuthUser(
  user: User,
  avatarUrl: string | null,
  oauthProviders: OAuthProvider[] = [],
): AuthUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl,
    role: user.role,
    plan: user.plan,
    hasPassword: user.passwordHash !== null,
    emailVerified: user.emailVerifiedAt !== null,
    oauthProviders,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}
