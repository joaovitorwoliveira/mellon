import { parseCookies } from './cookie.helper';
import {
  OAUTH_STATE_COOKIE,
  OAUTH_STATE_COOKIE_PATH,
  OAUTH_STATE_MAX_AGE_SECONDS,
} from './oauth-state.helper';

export function readOAuthStateCookie(
  cookieHeader: string | undefined,
): string | undefined {
  return parseCookies(cookieHeader)[OAUTH_STATE_COOKIE];
}

export function buildOAuthStateSetCookie(state: string): string {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${OAUTH_STATE_COOKIE}=${encodeURIComponent(state)}; HttpOnly; Path=${OAUTH_STATE_COOKIE_PATH}; Max-Age=${OAUTH_STATE_MAX_AGE_SECONDS}; SameSite=Lax${secure}`;
}

export function buildOAuthStateClearCookie(): string {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${OAUTH_STATE_COOKIE}=; HttpOnly; Path=${OAUTH_STATE_COOKIE_PATH}; Max-Age=0; SameSite=Lax${secure}`;
}
