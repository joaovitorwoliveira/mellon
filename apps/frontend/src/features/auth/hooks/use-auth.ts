import { useMutation, useQuery } from '@tanstack/react-query';

import { getMe, login, register } from '../api/auth.api';
import { selectIsAuthenticated, useAuth } from '../store/auth.store';

const CURRENT_USER_KEY = ['auth', 'me'] as const;

export function useLogin() {
  const setSession = useAuth((s) => s.setSession);
  return useMutation({ mutationFn: login, onSuccess: setSession });
}

export function useRegister() {
  const setSession = useAuth((s) => s.setSession);
  return useMutation({ mutationFn: register, onSuccess: setSession });
}

export function useCurrentUser() {
  const isAuthenticated = useAuth(selectIsAuthenticated);
  const setUser = useAuth((s) => s.setUser);
  return useQuery({
    queryKey: CURRENT_USER_KEY,
    queryFn: async () => {
      const user = await getMe();
      setUser(user);
      return user;
    },
    enabled: isAuthenticated,
  });
}

export function useLogout() {
  return useAuth((s) => s.clearSession);
}
