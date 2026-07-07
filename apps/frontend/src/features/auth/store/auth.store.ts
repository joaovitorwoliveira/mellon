import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { AuthResponse, AuthUser } from '@mellon/shared';

import { clearAuthToken, getAuthToken, setAuthToken } from '@/features/auth/utils/auth-token';

type AuthState = {
  token: string | null;
  user: AuthUser | null;
  setSession: (session: AuthResponse) => void;
  setUser: (user: AuthUser) => void;
  clearSession: () => void;
};

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      token: getAuthToken(),
      user: null,
      setSession: ({ accessToken, user }) => {
        setAuthToken(accessToken);
        set({ token: accessToken, user });
      },
      setUser: (user) => set({ user }),
      clearSession: () => {
        clearAuthToken();
        set({ token: null, user: null });
      },
    }),
    {
      name: 'mellon-auth',
      partialize: (s) => ({ user: s.user }),
    },
  ),
);

export const selectIsAuthenticated = (s: AuthState) => Boolean(s.token);
