import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { sendViaBrevo } from './core/adapters/brevo-mail.adapter';
import { readMailConfig } from './core/helpers/mail-config.helper';
import type { MailConfig, MailMessage } from './types';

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

    await sendViaBrevo(this.config, message);
  }
}
