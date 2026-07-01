import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import type { AuthenticatedUser } from '../../auth/types';
import { AuthService } from '../../auth/auth.service';
import { WorkspacesService } from '../workspaces.service';
import type { WorkspaceContext } from '../types';

const WORKSPACE_ID_HEADER = 'x-workspace-id';
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class WorkspaceMemberGuard implements CanActivate {
  constructor(
    private readonly workspacesService: WorkspacesService,
    private readonly authService: AuthService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<Request>();
    const user = req.user as AuthenticatedUser;

    const workspaceId = req.headers[WORKSPACE_ID_HEADER];
    if (!workspaceId || typeof workspaceId !== 'string') {
      throw new BadRequestException('Missing X-Workspace-Id header');
    }
    if (!UUID_REGEX.test(workspaceId)) {
      throw new BadRequestException('Invalid X-Workspace-Id header');
    }

    const role = await this.authService.findRoleById(user.userId);
    const isSystemAdmin = role === 'ADMIN';

    if (isSystemAdmin) {
      (req as Request & { workspace: WorkspaceContext }).workspace = {
        workspaceId,
        role: null,
        isOwner: false,
        isSystemAdmin: true,
      };
      return true;
    }

    const workspace = await this.workspacesService.findById(workspaceId);

    if (!workspace) {
      throw new ForbiddenException('Workspace not found or access denied');
    }

    const membership = await this.workspacesService.findMembership(
      workspaceId,
      user.userId,
    );

    if (!membership) {
      throw new ForbiddenException('You are not a member of this workspace');
    }

    (req as Request & { workspace: WorkspaceContext }).workspace = {
      workspaceId,
      role: membership.role,
      isOwner: membership.role === 'OWNER',
      isSystemAdmin: false,
    };

    return true;
  }
}
