import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';

import type { InvitationDto, Locale } from '@mellon/shared';

import { RequestLocale } from '../../common/decorators/request-locale.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { AuthenticatedUser } from '../auth/types';
import { CurrentWorkspace } from '../workspaces/decorators/current-workspace.decorator';
import { RequireOwnerGuard } from '../workspaces/guards/require-owner.guard';
import { WorkspaceMemberGuard } from '../workspaces/guards/workspace-member.guard';
import type { WorkspaceContext } from '../workspaces/types';
import { InviteMemberDto } from './dtos/invite-member.dto';
import { InvitationsService } from './invitations.service';

@Controller('workspaces/:workspaceId/invitations')
export class WorkspaceInvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, WorkspaceMemberGuard, RequireOwnerGuard)
  invite(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Body() dto: InviteMemberDto,
    @RequestLocale() locale: Locale,
  ): Promise<InvitationDto> {
    return this.invitationsService.invite(workspace.workspaceId, user.userId, dto, locale);
  }

  @Get()
  @UseGuards(JwtAuthGuard, WorkspaceMemberGuard, RequireOwnerGuard)
  list(@CurrentWorkspace() workspace: WorkspaceContext): Promise<InvitationDto[]> {
    return this.invitationsService.listByWorkspace(workspace.workspaceId);
  }

  @Delete(':invId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard, WorkspaceMemberGuard, RequireOwnerGuard)
  revoke(
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('invId', ParseUUIDPipe) invId: string,
  ): Promise<void> {
    return this.invitationsService.revoke(invId, workspace.workspaceId);
  }
}
