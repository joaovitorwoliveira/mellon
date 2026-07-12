import type { ConfigService } from '@nestjs/config';

import type { GithubAppConfig } from '../../types';

const PEM_PRIVATE_KEY_MARKER = 'PRIVATE KEY';

function requireString(config: ConfigService, key: string): string {
  const value = config.get<string>(key)?.trim();
  if (!value) {
    throw new Error(`${key} is not configured`);
  }
  return value;
}

export function readGithubAppConfig(config: ConfigService): GithubAppConfig {
  const privateKeyBase64 = requireString(config, 'GITHUB_APP_PRIVATE_KEY_BASE64');
  const privateKeyPem = Buffer.from(privateKeyBase64, 'base64').toString('utf8').trim();
  if (!privateKeyPem.includes(PEM_PRIVATE_KEY_MARKER)) {
    throw new Error('GITHUB_APP_PRIVATE_KEY_BASE64 does not decode to a PEM private key');
  }

  return {
    appId: requireString(config, 'GITHUB_APP_ID'),
    privateKeyPem,
    slug: requireString(config, 'GITHUB_APP_SLUG'),
    webhookSecret: requireString(config, 'GITHUB_APP_WEBHOOK_SECRET'),
  };
}
