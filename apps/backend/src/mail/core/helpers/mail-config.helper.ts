import type { ConfigService } from '@nestjs/config';

import type { MailConfig } from '../../types';

function requireString(config: ConfigService, key: string): string {
  const value = config.get<string>(key)?.trim();
  if (!value) {
    throw new Error(`${key} is not configured`);
  }
  return value;
}

export function readMailConfig(config: ConfigService): MailConfig {
  return {
    apiKey: requireString(config, 'BREVO_API_KEY'),
    fromEmail: requireString(config, 'MAIL_FROM_EMAIL'),
    fromName: requireString(config, 'MAIL_FROM_NAME'),
  };
}
