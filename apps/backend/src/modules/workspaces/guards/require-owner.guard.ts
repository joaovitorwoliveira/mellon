import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import type { WorkspaceContext } from '../types';

@Injectable()
export class RequireOwnerGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest<Request>();
    const workspace = (req as Request & { workspace?: WorkspaceContext })
      .workspace;

    if (!workspace) {
      throw new ForbiddenException('Workspace context is missing');
    }

    if (workspace.isOwner || workspace.isSystemAdmin) {
      return true;
    }

    throw new ForbiddenException(
      'Only workspace owners can perform this action',
    );
  }
}
