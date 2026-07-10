import type { AuthUser } from '@mellon/shared';

export function userDisplayName(
  user: Pick<AuthUser, 'name' | 'email'> | null | undefined,
  fallback: string,
): string {
  if (!user) return fallback;
  if (user.name?.trim()) return user.name.trim();
  return user.email.split('@')[0] ?? fallback;
}

export function userInitial(user: Pick<AuthUser, 'name' | 'email'> | null | undefined): string {
  const source = user?.name?.trim() || user?.email;
  return source?.[0]?.toUpperCase() ?? '?';
}
