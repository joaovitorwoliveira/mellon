import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type { InvitationDto, Locale } from '@mellon/shared';

import { MailService } from '../../mail/mail.service';
import { AuthService } from '../auth/auth.service';
import { readFrontendUrl } from '../auth/core/helpers/auth-config.helper';
import { RealtimeService } from '../realtime/realtime.service';
import { WorkspacesService } from '../workspaces/workspaces.service';
import { listMyInvitationsUseCase } from './core/use-cases/read/list-my-invitations.use-case';
import { listWorkspaceInvitationsUseCase } from './core/use-cases/read/list-workspace-invitations.use-case';
import { acceptInvitationUseCase } from './core/use-cases/write/accept-invitation.use-case';
import { declineInvitationUseCase } from './core/use-cases/write/decline-invitation.use-case';
import { inviteMemberUseCase } from './core/use-cases/write/invite-member.use-case';
import { revokeInvitationUseCase } from './core/use-cases/write/revoke-invitation.use-case';
import type { InviteMemberDto } from './dtos/invite-member.dto';
import { InvitationsRepository } from './invitations.repository';

@Injectable()
export class InvitationsService {
  private readonly logger = new Logger(InvitationsService.name);
  private readonly frontendUrl: string;

  constructor(
    private readonly repository: InvitationsRepository,
    private readonly workspacesService: WorkspacesService,
    private readonly authService: AuthService,
    private readonly mail: MailService,
    private readonly realtime: RealtimeService,
    config: ConfigService,
  ) {
    this.frontendUrl = readFrontendUrl(config);
  }

  invite(
    workspaceId: string,
    invitedById: string,
    dto: InviteMemberDto,
    inviterLocale: Locale,
  ): Promise<InvitationDto> {
    return inviteMemberUseCase(
      {
        repository: this.repository,
        getWorkspaceName: (id) => this.workspacesService.getName(id),
        getOwnerId: async (id) => {
          const workspace = await this.workspacesService.findById(id);
          if (!workspace) throw new Error(`Workspace ${id} not found`);
          return workspace.ownerId;
        },
        findPlanById: (userId) => this.authService.findPlanById(userId),
        countMembers: (id) => this.workspacesService.countMembers(id),
        findUserIdByEmail: (email) => this.authService.findUserIdByEmail(email),
        findMembership: (wsId, userId) => this.workspacesService.findMembership(wsId, userId),
        sendMail: (message) => this.mail.send(message),
        notifyUser: (userId, event) => this.realtime.emitToUser(userId, event),
        frontendUrl: this.frontendUrl,
        logMailFailure: (message, error) =>
          this.logger.error(message, error instanceof Error ? error.stack : error),
      },
      { workspaceId, email: dto.email, invitedById, role: dto.role, inviterLocale },
    );
  }

  listByWorkspace(workspaceId: string): Promise<InvitationDto[]> {
    return listWorkspaceInvitationsUseCase(
      {
        repository: this.repository,
        getWorkspaceName: (id) => this.workspacesService.getName(id),
      },
      { workspaceId },
    );
  }

  revoke(invitationId: string, workspaceId: string): Promise<void> {
    return revokeInvitationUseCase(
      {
        repository: this.repository,
        findUserIdByEmail: (email) => this.authService.findUserIdByEmail(email),
        notifyUser: (userId, event) => this.realtime.emitToUser(userId, event),
      },
      { invitationId, workspaceId },
    );
  }

  listMine(callerEmail: string): Promise<InvitationDto[]> {
    return listMyInvitationsUseCase({ repository: this.repository }, callerEmail);
  }

  accept(invitationId: string, callerId: string, callerEmail: string): Promise<InvitationDto> {
    return acceptInvitationUseCase(
      {
        repository: this.repository,
        findMembership: (wsId, userId) => this.workspacesService.findMembership(wsId, userId),
        addWorkspaceMember: (wsId, userId, role) =>
          this.workspacesService.addMember(wsId, userId, role),
        isEmailVerified: (userId) => this.authService.isEmailVerified(userId),
      },
      { invitationId, callerId, callerEmail },
    );
  }

  decline(invitationId: string, callerEmail: string): Promise<InvitationDto> {
    return declineInvitationUseCase({ repository: this.repository }, { invitationId, callerEmail });
  }
}
