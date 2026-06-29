import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import type { AuthenticatedUser } from '../../auth/types';
import { PrismaService } from '../../../prisma/prisma.service';
import type { WorkspaceContext } from '../types';

const WORKSPACE_ID_HEADER = 'x-workspace-id';
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class WorkspaceMemberGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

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

    const dbUser = await this.prisma.user.findUnique({
      where: { id: user.userId },
      select: { role: true },
    });

    const isSystemAdmin = dbUser?.role === 'ADMIN';

    if (isSystemAdmin) {
      (req as Request & { workspace: WorkspaceContext }).workspace = {
        workspaceId,
        isOwner: false,
        isSystemAdmin: true,
      };
      return true;
    }

    const workspace = await this.prisma.workspace.findUnique({
      where: { id: workspaceId },
      select: { ownerId: true },
    });

    if (!workspace) {
      throw new ForbiddenException('Workspace not found or access denied');
    }

    const membership = await this.prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId: user.userId } },
    });

    if (!membership) {
      throw new ForbiddenException('You are not a member of this workspace');
    }

    (req as Request & { workspace: WorkspaceContext }).workspace = {
      workspaceId,
      isOwner: workspace.ownerId === user.userId,
      isSystemAdmin: false,
    };

    return true;
  }
}
