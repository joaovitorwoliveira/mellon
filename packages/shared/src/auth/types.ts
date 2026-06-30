import type { Id, UserPlan, UserRole } from '../common/types.js';

export type AuthUser = {
  id: Id;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  role: UserRole;
  plan: UserPlan;
  createdAt: string;
  updatedAt: string;
};

export type RegisterRequest = { email: string; password: string };
export type LoginRequest = { email: string; password: string };
export type AuthResponse = { accessToken: string; user: AuthUser };
export type UpdateProfileRequest = {
  name?: string;
  avatarKey?: string | null;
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
