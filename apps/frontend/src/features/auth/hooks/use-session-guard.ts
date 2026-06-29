import { useEffect } from 'react';

import { ApiError } from '@/common/api/client';

import { useCurrentUser, useLogout } from './use-auth';

const UNAUTHORIZED = 401;

export function useSessionGuard() {
  const { error } = useCurrentUser();
  const logout = useLogout();

  useEffect(() => {
    if (error instanceof ApiError && error.status === UNAUTHORIZED) logout();
  }, [error, logout]);
}
