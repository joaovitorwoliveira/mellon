import { createHmac, randomBytes, timingSafeEqual } from 'crypto';

const STATE_TTL_MS = 10 * 60 * 1000;

function signPayload(secret: string, payload: string): string {
  return createHmac('sha256', secret).update(payload).digest('hex');
}

export function createOAuthState(secret: string): string {
  const nonce = randomBytes(16).toString('hex');
  const expiresAt = Date.now() + STATE_TTL_MS;
  const payload = `${nonce}.${expiresAt}`;
  return `${payload}.${signPayload(secret, payload)}`;
}

export function verifyOAuthState(secret: string, state: string): boolean {
  const parts = state.split('.');
  if (parts.length !== 3) {
    return false;
  }

  const [nonce, expiresAtStr, signature] = parts;
  const payload = `${nonce}.${expiresAtStr}`;
  const expected = signPayload(secret, payload);

  const sigBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (
    sigBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(sigBuffer, expectedBuffer)
  ) {
    return false;
  }

  const expiresAt = Number(expiresAtStr);
  return Number.isFinite(expiresAt) && Date.now() <= expiresAt;
}

export const OAUTH_STATE_COOKIE = 'oauth_state';
export const OAUTH_STATE_COOKIE_PATH = '/auth/github';
export const OAUTH_STATE_MAX_AGE_SECONDS = 600;
