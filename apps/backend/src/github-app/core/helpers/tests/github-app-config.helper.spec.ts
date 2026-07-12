import type { ConfigService } from '@nestjs/config';

import { readGithubAppConfig } from '../github-app-config.helper';

const PEM = '-----BEGIN RSA PRIVATE KEY-----\nMIIabc\n-----END RSA PRIVATE KEY-----\n';

function makeConfig(values: Record<string, string | undefined>): ConfigService {
  return { get: jest.fn((key: string) => values[key]) } as unknown as ConfigService;
}

describe('readGithubAppConfig', () => {
  it('decodes the base64 private key into a PEM string', () => {
    const config = makeConfig({
      GITHUB_APP_ID: '123456',
      GITHUB_APP_PRIVATE_KEY_BASE64: Buffer.from(PEM).toString('base64'),
      GITHUB_APP_SLUG: 'mellon-sync',
      GITHUB_APP_WEBHOOK_SECRET: 'webhook-secret',
    });

    expect(readGithubAppConfig(config)).toEqual({
      appId: '123456',
      privateKeyPem: PEM.trim(),
      slug: 'mellon-sync',
      webhookSecret: 'webhook-secret',
    });
  });

  it('throws when a required variable is missing', () => {
    const config = makeConfig({
      GITHUB_APP_PRIVATE_KEY_BASE64: Buffer.from(PEM).toString('base64'),
      GITHUB_APP_SLUG: 'mellon-sync',
    });

    expect(() => readGithubAppConfig(config)).toThrow('GITHUB_APP_ID is not configured');
  });

  it('throws when the decoded value is not a PEM private key', () => {
    const config = makeConfig({
      GITHUB_APP_ID: '123456',
      GITHUB_APP_PRIVATE_KEY_BASE64: Buffer.from('not a key').toString('base64'),
      GITHUB_APP_SLUG: 'mellon-sync',
    });

    expect(() => readGithubAppConfig(config)).toThrow(
      'GITHUB_APP_PRIVATE_KEY_BASE64 does not decode to a PEM private key',
    );
  });
});
