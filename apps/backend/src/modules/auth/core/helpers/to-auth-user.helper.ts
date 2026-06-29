import type { AuthUser } from '@mellon/shared';
import type { User } from '@prisma/client';

/** Maps a persisted User row to the wire contract (dates as ISO strings,
 * passwordHash never leaves the backend). */
export function toAuthUser(user: User): AuthUser {
  return {
    id: user.id,
    email: user.email,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}
