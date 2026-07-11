import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

import type { Locale } from '@mellon/shared';

import { resolveLocale } from '../helpers/resolve-locale.helper';

export const RequestLocale = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): Locale => {
    const request = ctx
      .switchToHttp()
      .getRequest<{ headers: Record<string, string | undefined> }>();
    return resolveLocale(request.headers['accept-language']);
  },
);
