import type { AuthUser } from '@mellon/shared';

import { userInitial } from '@/common/utils/user-display';

type UserAvatarProps = {
  user: Pick<AuthUser, 'name' | 'email' | 'avatarUrl'> | null | undefined;
  size?: number;
  className?: string;
};

export function UserAvatar({ user, size = 56, className = '' }: UserAvatarProps) {
  const initial = userInitial(user);
  const fontSize = Math.round(size * 0.36);

  if (user?.avatarUrl) {
    return (
      <img
        src={user.avatarUrl}
        alt=""
        width={size}
        height={size}
        className={`flex-none rounded-full object-cover ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <div
      className={`flex flex-none items-center justify-center rounded-full border border-accent-border bg-accent-subtle font-semibold text-accent ${className}`}
      style={{ width: size, height: size, fontSize }}
    >
      {initial}
    </div>
  );
}
