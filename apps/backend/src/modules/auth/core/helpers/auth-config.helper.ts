import type { ConfigService } from '@nestjs/config';
import type { GitHubOAuthConfig } from './github-oauth.helper';

function requireString(config: ConfigService, key: string): string {
  const value = config.get<string>(key)?.trim();
  if (!value) {
    throw new Error(`${key} is not configured`);
  }
  return value;
}

export function readGitHubOAuthConfig(
  config: ConfigService,
): GitHubOAuthConfig {
  const port = config.get<string>('PORT', '3000');
  const callbackUrl =
    config.get<string>('GITHUB_CALLBACK_URL') ??
    `http://localhost:${port}/auth/github/callback`;

  return {
    clientId: requireString(config, 'GITHUB_CLIENT_ID'),
    clientSecret: requireString(config, 'GITHUB_CLIENT_SECRET'),
    callbackUrl,
  };
}

export function readFrontendUrl(config: ConfigService): string {
  return requireString(config, 'FRONTEND_URL');
}

export function readOAuthSecret(config: ConfigService): string {
  return requireString(config, 'JWT_SECRET');
}
