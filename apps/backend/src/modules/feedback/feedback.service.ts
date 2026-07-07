import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { MailService } from '../../mail/mail.service';
import type { AuthenticatedUser } from '../auth/types';
import { submitFeedbackUseCase } from './core/use-cases/write/submit-feedback.use-case';
import type { SubmitFeedbackDto } from './dtos/submit-feedback.dto';

@Injectable()
export class FeedbackService {
  constructor(
    private readonly mailService: MailService,
    private readonly configService: ConfigService,
  ) {}

  async submit(
    user: AuthenticatedUser,
    dto: SubmitFeedbackDto,
    workspaceId?: string,
  ): Promise<void> {
    const feedbackToEmail = this.configService.get<string>('FEEDBACK_TO_EMAIL');
    if (!feedbackToEmail) {
      throw new ServiceUnavailableException('Feedback is not available right now.');
    }

    await submitFeedbackUseCase(
      {
        sendMail: (message) => this.mailService.send(message),
        feedbackToEmail,
      },
      {
        type: dto.type,
        message: dto.message,
        userEmail: user.email,
        userId: user.userId,
        workspaceId,
      },
    );
  }
}
