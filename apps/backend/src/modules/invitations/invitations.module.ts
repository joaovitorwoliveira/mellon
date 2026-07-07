import { Module } from '@nestjs/common';

import { MailModule } from '../../mail/mail.module';
import { AuthModule } from '../auth/auth.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { WorkspacesModule } from '../workspaces/workspaces.module';
import { InvitationsController } from './invitations.controller';
import { InvitationsRepository } from './invitations.repository';
import { InvitationsService } from './invitations.service';
import { WorkspaceInvitationsController } from './workspace-invitations.controller';

@Module({
  imports: [WorkspacesModule, AuthModule, MailModule, RealtimeModule],
  controllers: [InvitationsController, WorkspaceInvitationsController],
  providers: [InvitationsService, InvitationsRepository],
  exports: [InvitationsService],
})
export class InvitationsModule {}
