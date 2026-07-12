import {
  Controller,
  Headers,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
  type RawBodyRequest,
} from '@nestjs/common';
import type { Request, Response } from 'express';

import { SyncService } from './sync.service';

const PUSH_EVENT = 'push';

@Controller('github-sync')
export class SyncWebhookController {
  constructor(private readonly syncService: SyncService) {}

  @Post('webhook')
  handleWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Res({ passthrough: true }) res: Response,
    @Headers('x-github-event') event: string | undefined,
    @Headers('x-hub-signature-256') signature: string | undefined,
  ): void {
    const rawBody = req.rawBody;
    if (!rawBody || !this.syncService.verifyWebhookSignature(rawBody, signature)) {
      throw new UnauthorizedException('Invalid webhook signature');
    }

    if (event !== PUSH_EVENT) {
      res.status(HttpStatus.NO_CONTENT);
      return;
    }

    this.syncService.handlePushWebhook(req.body as unknown);
    res.status(HttpStatus.ACCEPTED);
  }
}
