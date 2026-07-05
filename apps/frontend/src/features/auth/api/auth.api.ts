import type {
  AuthResponse,
  AuthUser,
  ConfirmEmailChangeRequest,
  ForgotPasswordRequest,
  LoginRequest,
  RegisterRequest,
  RequestEmailChangeRequest,
  ResetPasswordRequest,
  SetPasswordRequest,
  UpdateProfileRequest,
  VerifyEmailRequest,
} from '@mellon/shared';

import { API_BASE_URL, apiClient } from '@/common/api/client';

export { API_BASE_URL };

export function login(input: LoginRequest): Promise<AuthResponse> {
  return apiClient.post<AuthResponse>('/auth/login', input);
}

export function register(input: RegisterRequest): Promise<AuthResponse> {
  return apiClient.post<AuthResponse>('/auth/register', input);
}

export function getMe(): Promise<AuthUser> {
  return apiClient.get<AuthUser>('/auth/me');
}

export function updateProfile(input: UpdateProfileRequest): Promise<AuthUser> {
  return apiClient.patch<AuthUser>('/auth/me', input);
}

export function requestEmailChange(input: RequestEmailChangeRequest): Promise<void> {
  return apiClient.post<void>('/auth/me/email-change', input);
}

export function confirmEmailChange(input: ConfirmEmailChangeRequest): Promise<AuthUser> {
  return apiClient.post<AuthUser>('/auth/email-change/confirm', input);
}

export function verifyEmail(input: VerifyEmailRequest): Promise<AuthUser> {
  return apiClient.post<AuthUser>('/auth/verify-email', input);
}

export function resendVerificationEmail(): Promise<void> {
  return apiClient.post<void>('/auth/verify-email/resend', {});
}

export function forgotPassword(input: ForgotPasswordRequest): Promise<void> {
  return apiClient.post<void>('/auth/forgot-password', input);
}

export function resetPassword(input: ResetPasswordRequest): Promise<void> {
  return apiClient.post<void>('/auth/reset-password', input);
}

export function setPassword(input: SetPasswordRequest): Promise<AuthUser> {
  return apiClient.post<AuthUser>('/auth/me/password', input);
}

export function startGitHubOAuth(): void {
  window.location.href = `${API_BASE_URL}/auth/github`;
}
