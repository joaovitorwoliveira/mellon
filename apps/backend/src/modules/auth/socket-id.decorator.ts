import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const SocketId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string | undefined => {
    const request = ctx
      .switchToHttp()
      .getRequest<{ headers: Record<string, string | undefined> }>();
    return request.headers['x-socket-id'];
  },
);
