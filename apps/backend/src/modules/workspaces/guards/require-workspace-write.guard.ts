import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import type { WorkspaceContext } from '../types';

@Injectable()
export class RequireWorkspaceWriteGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest<Request>();
    const workspace = (req as Request & { workspace?: WorkspaceContext })
      .workspace;

    if (!workspace) {
      throw new ForbiddenException('Workspace context is missing');
    }

    if (workspace.isSystemAdmin) {
      return true;
    }

    if (workspace.role === 'OWNER' || workspace.role === 'MEMBER') {
      return true;
    }

    throw new ForbiddenException('Guests have read-only access');
  }
}
