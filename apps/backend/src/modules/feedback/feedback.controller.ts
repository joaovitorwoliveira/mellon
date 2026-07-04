import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';

import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { AuthenticatedUser } from '../auth/types';
import { FeedbackService } from './feedback.service';
import { SubmitFeedbackDto } from './dtos/submit-feedback.dto';

@Controller('feedback')
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  submit(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SubmitFeedbackDto,
    @Headers('x-workspace-id') workspaceId?: string,
  ): Promise<void> {
    return this.feedbackService.submit(user, dto, workspaceId);
  }
}
