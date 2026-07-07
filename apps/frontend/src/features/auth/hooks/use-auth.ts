import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import type {
  ConfirmEmailChangeRequest,
  RequestEmailChangeRequest,
  SetPasswordRequest,
  UpdateProfileRequest,
  VerifyEmailRequest,
} from '@mellon/shared';

import { queryClient } from '@/common/api/query-client';

import {
  confirmEmailChange,
  getMe,
  login,
  register,
  requestEmailChange,
  resendVerificationEmail,
  setPassword,
  updateProfile,
  verifyEmail,
} from '../api/auth.api';
import { selectIsAuthenticated, useAuth } from '../store/auth.store';

export const CURRENT_USER_KEY = ['auth', 'me'] as const;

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

export function useUpdateProfile() {
  const setUser = useAuth((s) => s.setUser);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateProfileRequest) => updateProfile(input),
    onSuccess: (user) => {
      setUser(user);
      qc.setQueryData(CURRENT_USER_KEY, user);
    },
  });
}

export function useRequestEmailChange() {
  return useMutation({
    mutationFn: (input: RequestEmailChangeRequest) => requestEmailChange(input),
  });
}

export function useConfirmEmailChange() {
  const setUser = useAuth((s) => s.setUser);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ConfirmEmailChangeRequest) => confirmEmailChange(input),
    onSuccess: (user) => {
      setUser(user);
      qc.setQueryData(CURRENT_USER_KEY, user);
    },
  });
}

export function useSetPassword() {
  const setUser = useAuth((s) => s.setUser);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: SetPasswordRequest) => setPassword(input),
    onSuccess: (user) => {
      setUser(user);
      qc.setQueryData(CURRENT_USER_KEY, user);
    },
  });
}

export function useVerifyEmail() {
  const setUser = useAuth((s) => s.setUser);
  const token = useAuth((s) => s.token);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: VerifyEmailRequest) => verifyEmail(input),
    onSuccess: (user) => {
      if (!token) return;
      setUser(user);
      qc.setQueryData(CURRENT_USER_KEY, user);
    },
  });
}

export function useResendVerificationEmail() {
  return useMutation({ mutationFn: resendVerificationEmail });
}

export function useLogout() {
  const clearSession = useAuth((s) => s.clearSession);
  const navigate = useNavigate();

  return () => {
    clearSession();
    queryClient.clear();
    navigate('/login', { replace: true });
  };
}
