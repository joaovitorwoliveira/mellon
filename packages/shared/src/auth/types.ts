import type { Id, UserPlan, UserRole } from '../common/types.js';

export type AuthUser = {
  id: Id;
  email: string;
  role: UserRole;
  plan: UserPlan;
  createdAt: string;
  updatedAt: string;
};

export type RegisterRequest = { email: string; password: string };
export type LoginRequest = { email: string; password: string };
export type AuthResponse = { accessToken: string; user: AuthUser };
