import type { ConfigService } from '@nestjs/config';

const DEFAULT_MOONSHOT_BASE_URL = 'https://api.moonshot.ai/v1';

export type KimiConfig = {
  apiKey: string | undefined;
  baseUrl: string;
};

export function readKimiConfig(config: ConfigService): KimiConfig {
  return {
    apiKey: config.get<string>('MOONSHOT_API_KEY') || undefined,
    baseUrl: config.get<string>('MOONSHOT_BASE_URL', DEFAULT_MOONSHOT_BASE_URL),
  };
}
