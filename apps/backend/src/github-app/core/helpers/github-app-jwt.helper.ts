import { createSign } from 'node:crypto';

const IAT_BACKDATE_SECONDS = 60;
const EXPIRY_SECONDS = 9 * 60;

export type SignGithubAppJwtInput = {
  appId: string;
  privateKeyPem: string;
  now?: Date;
};

function base64UrlJson(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

export function signGithubAppJwt(input: SignGithubAppJwtInput): string {
  const issuedAtSeconds = Math.floor((input.now ?? new Date()).getTime() / 1000);
  const header = { alg: 'RS256', typ: 'JWT' };
  const payload = {
    iat: issuedAtSeconds - IAT_BACKDATE_SECONDS,
    exp: issuedAtSeconds + EXPIRY_SECONDS,
    iss: input.appId,
  };

  const signingInput = `${base64UrlJson(header)}.${base64UrlJson(payload)}`;
  const signer = createSign('RSA-SHA256');
  signer.update(signingInput);
  signer.end();
  const signature = signer.sign(input.privateKeyPem, 'base64url');

  return `${signingInput}.${signature}`;
}
