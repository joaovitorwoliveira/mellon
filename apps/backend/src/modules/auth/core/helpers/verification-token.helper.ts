import { createHash, randomBytes } from 'crypto';

export function createRawToken(): string {
  return randomBytes(32).toString('hex');
}

export function hashToken(raw: string): string {
  return createHash('sha256').update(raw).digest('hex');
}

export const VERIFICATION_TOKEN_TTL_MS = 60 * 60 * 1000;

export function verificationTokenExpiresAt(now = Date.now()): Date {
  return new Date(now + VERIFICATION_TOKEN_TTL_MS);
}
