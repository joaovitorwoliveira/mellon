import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { InvitationDto } from '@mellon/shared';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { AuthenticatedUser } from '../auth/types';
import { InvitationsService } from './invitations.service';

@Controller('invitations')
@UseGuards(JwtAuthGuard)
export class InvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  @Get('me')
  listMine(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<InvitationDto[]> {
    return this.invitationsService.listMine(user.email);
  }

  @Post(':invId/accept')
  @HttpCode(HttpStatus.OK)
  accept(
    @CurrentUser() user: AuthenticatedUser,
    @Param('invId', ParseUUIDPipe) invId: string,
  ): Promise<InvitationDto> {
    return this.invitationsService.accept(invId, user.userId, user.email);
  }

  @Post(':invId/decline')
  @HttpCode(HttpStatus.OK)
  decline(
    @CurrentUser() user: AuthenticatedUser,
    @Param('invId', ParseUUIDPipe) invId: string,
  ): Promise<InvitationDto> {
    return this.invitationsService.decline(invId, user.email);
  }
}
