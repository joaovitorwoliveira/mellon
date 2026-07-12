import { createHmac, timingSafeEqual } from 'node:crypto';

const SIGNATURE_PREFIX = 'sha256=';
const HMAC_ALGORITHM = 'sha256';
const DIGEST_ENCODING = 'hex';
const COMPARE_ENCODING = 'utf8';

export function verifyGithubWebhookSignature(
  secret: string,
  rawBody: Buffer,
  signatureHeader: string | undefined,
): boolean {
  if (!signatureHeader || !signatureHeader.startsWith(SIGNATURE_PREFIX)) {
    return false;
  }

  const digest = createHmac(HMAC_ALGORITHM, secret).update(rawBody).digest(DIGEST_ENCODING);
  const expected = Buffer.from(`${SIGNATURE_PREFIX}${digest}`, COMPARE_ENCODING);
  const provided = Buffer.from(signatureHeader, COMPARE_ENCODING);

  if (expected.length !== provided.length) {
    return false;
  }
  return timingSafeEqual(expected, provided);
}
