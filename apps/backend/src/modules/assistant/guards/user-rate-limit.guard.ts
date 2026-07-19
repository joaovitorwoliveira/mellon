import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';

import type { AuthenticatedUser } from '../../auth/types';

@Injectable()
export class UserRateLimitGuard extends ThrottlerGuard {
  protected getTracker(req: Request & { user?: AuthenticatedUser }): Promise<string> {
    return Promise.resolve(req.user?.userId ?? req.ip ?? 'anonymous');
  }
}
