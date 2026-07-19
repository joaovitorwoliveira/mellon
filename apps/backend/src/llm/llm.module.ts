import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { KimiLlmAdapter } from './core/adapters/kimi-llm.adapter';
import { readKimiConfig } from './core/helpers/kimi-config.helper';
import { LLM_PROVIDER } from './llm.tokens';

@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: LLM_PROVIDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => new KimiLlmAdapter(readKimiConfig(config)),
    },
  ],
  exports: [LLM_PROVIDER],
})
export class LlmModule {}
