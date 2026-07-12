import { createHmac } from 'node:crypto';

import { verifyGithubWebhookSignature } from '../verify-webhook-signature.helper';

const SECRET = 'top-secret';

function sign(secret: string, body: Buffer): string {
  return `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`;
}

describe('verifyGithubWebhookSignature', () => {
  const body = Buffer.from(JSON.stringify({ ref: 'refs/heads/main' }));

  it('accepts a signature produced with the same secret and body', () => {
    expect(verifyGithubWebhookSignature(SECRET, body, sign(SECRET, body))).toBe(true);
  });

  it('rejects a signature produced with a different secret', () => {
    expect(verifyGithubWebhookSignature(SECRET, body, sign('other-secret', body))).toBe(false);
  });

  it('rejects a signature that does not match the body', () => {
    const tampered = Buffer.from(JSON.stringify({ ref: 'refs/heads/other' }));
    expect(verifyGithubWebhookSignature(SECRET, body, sign(SECRET, tampered))).toBe(false);
  });

  it('rejects a missing signature header', () => {
    expect(verifyGithubWebhookSignature(SECRET, body, undefined)).toBe(false);
  });

  it('rejects a signature without the sha256 prefix', () => {
    const digest = createHmac('sha256', SECRET).update(body).digest('hex');
    expect(verifyGithubWebhookSignature(SECRET, body, digest)).toBe(false);
  });
});
