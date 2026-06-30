import type { AuthUser } from '@mellon/shared';
import type { User } from '@prisma/client';

export function toAuthUser(user: User, avatarUrl: string | null): AuthUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl,
    role: user.role,
    plan: user.plan,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}
