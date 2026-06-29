import type { AuthResponse, AuthUser, LoginRequest, RegisterRequest } from '@mellon/shared';

import { apiClient } from '@/common/api/client';

export function login(input: LoginRequest): Promise<AuthResponse> {
  return apiClient.post<AuthResponse>('/auth/login', input);
}

export function register(input: RegisterRequest): Promise<AuthResponse> {
  return apiClient.post<AuthResponse>('/auth/register', input);
}

export function getMe(): Promise<AuthUser> {
  return apiClient.get<AuthUser>('/auth/me');
}
