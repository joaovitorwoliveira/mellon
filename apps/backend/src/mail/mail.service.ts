import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { sendViaBrevo } from './core/adapters/brevo-mail.adapter';
import { readMailConfig } from './core/helpers/mail-config.helper';
import type { MailConfig, MailMessage } from './types';

const TRANSIENT_SEND_ATTEMPTS = 3;
const TRANSIENT_RETRY_DELAY_MS = 400;

function isTransientMailError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const message = error.message.toLowerCase();
  return (
    error.name === 'TypeError' ||
    message.includes('fetch failed') ||
    message.includes('network') ||
    message.includes('econnreset') ||
    message.includes('etimedout') ||
    message.includes('enotfound')
  );
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly config: MailConfig;
  private readonly isProduction: boolean;

  constructor(configService: ConfigService) {
    this.config = readMailConfig(configService);
    this.isProduction = configService.get<string>('NODE_ENV') === 'production';
  }

  async send(message: MailMessage): Promise<void> {
    if (!this.isProduction && message.debugPayload) {
      this.logger.debug(`Mail debug payload: ${message.debugPayload}`);
    }

    let lastError: unknown;
    for (let attempt = 1; attempt <= TRANSIENT_SEND_ATTEMPTS; attempt += 1) {
      try {
        await sendViaBrevo(this.config, message);
        return;
      } catch (error) {
        lastError = error;
        if (!isTransientMailError(error) || attempt === TRANSIENT_SEND_ATTEMPTS) {
          throw error;
        }
        this.logger.warn(
          `Transient mail failure (attempt ${attempt}/${TRANSIENT_SEND_ATTEMPTS}); retrying`,
        );
        await delay(TRANSIENT_RETRY_DELAY_MS * attempt);
      }
    }

    throw lastError;
  }
}
