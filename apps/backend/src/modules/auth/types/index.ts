import type { Id } from '@mellon/shared';

export type JwtPayload = { sub: Id; email: string };

export type AuthenticatedUser = { userId: Id; email: string };

export type SignToken = (payload: JwtPayload) => string;
