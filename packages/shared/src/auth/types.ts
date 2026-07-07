import type { Id, OAuthProvider, UserPlan, UserRole } from '../common/types.js';

export type AuthUser = {
  id: Id;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  role: UserRole;
  plan: UserPlan;
  hasPassword: boolean;
  emailVerified: boolean;
  oauthProviders: OAuthProvider[];
  createdAt: string;
  updatedAt: string;
};

export type RegisterRequest = { email: string; password: string; name?: string };
export type LoginRequest = { email: string; password: string };
export type AuthResponse = { accessToken: string; user: AuthUser };
export type UpdateProfileRequest = {
  name?: string;
  avatarKey?: null;
};

export type RequestEmailChangeRequest = {
  newEmail: string;
  currentPassword?: string;
};

export type ConfirmEmailChangeRequest = { token: string };

export type VerifyEmailRequest = { token: string };

export type ForgotPasswordRequest = { email: string };

export type ResetPasswordRequest = {
  token: string;
  newPassword: string;
};

export type SetPasswordRequest = {
  currentPassword?: string;
  newPassword: string;
};

export type PresignAvatarUploadRequest = {
  contentType: string;
  contentLength: number;
};

export type PresignAvatarUploadResponse = {
  url: string;
  key: string;
  expiresInSeconds: number;
};

export type ConfirmAvatarUploadRequest = {
  key: string;
};
