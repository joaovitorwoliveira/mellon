import type { Id } from '@mellon/shared';

/** Signed into the JWT. `sub` is the user id (JWT standard claim). */
export type JwtPayload = { sub: Id; email: string };

/** Shape attached to `request.user` after the JWT strategy validates. */
export type AuthenticatedUser = { userId: Id; email: string };

/** Signs a JWT for a user. Injected into use-cases as a dependency so the
 * logic stays free of Nest DI. */
export type SignToken = (payload: JwtPayload) => string;
