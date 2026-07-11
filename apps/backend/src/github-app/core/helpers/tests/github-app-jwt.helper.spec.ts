import { createVerify, generateKeyPairSync } from 'node:crypto';

import { signGithubAppJwt } from '../github-app-jwt.helper';

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });

function decodeSegment(segment: string): Record<string, unknown> {
  return JSON.parse(Buffer.from(segment, 'base64url').toString('utf8')) as Record<string, unknown>;
}

describe('signGithubAppJwt', () => {
  const privateKeyPem = privateKey.export({ type: 'pkcs1', format: 'pem' }).toString();

  it('produces a verifiable RS256 compact JWT with the app id as issuer', () => {
    const now = new Date('2026-07-11T12:00:00.000Z');
    const token = signGithubAppJwt({ appId: '123456', privateKeyPem, now });

    const [header, payload, signature] = token.split('.');
    expect(decodeSegment(header)).toEqual({ alg: 'RS256', typ: 'JWT' });

    const claims = decodeSegment(payload);
    const nowSeconds = Math.floor(now.getTime() / 1000);
    expect(claims.iss).toBe('123456');
    expect(claims.iat).toBe(nowSeconds - 60);
    expect(claims.exp).toBe(nowSeconds + 9 * 60);

    const verifier = createVerify('RSA-SHA256');
    verifier.update(`${header}.${payload}`);
    verifier.end();
    expect(verifier.verify(publicKey, signature, 'base64url')).toBe(true);
  });
});
