import { Injectable } from '@nestjs/common';
import type { InvitationDto } from '@mellon/shared';
import { AuthService } from '../auth/auth.service';
import { WorkspacesService } from '../workspaces/workspaces.service';
import { acceptInvitationUseCase } from './core/use-cases/write/accept-invitation.use-case';
import { declineInvitationUseCase } from './core/use-cases/write/decline-invitation.use-case';
import { inviteMemberUseCase } from './core/use-cases/write/invite-member.use-case';
import { revokeInvitationUseCase } from './core/use-cases/write/revoke-invitation.use-case';
import { listMyInvitationsUseCase } from './core/use-cases/read/list-my-invitations.use-case';
import { listWorkspaceInvitationsUseCase } from './core/use-cases/read/list-workspace-invitations.use-case';
import type { InviteMemberDto } from './dtos/invite-member.dto';
import { InvitationsRepository } from './invitations.repository';

@Injectable()
export class InvitationsService {
  constructor(
    private readonly repository: InvitationsRepository,
    private readonly workspacesService: WorkspacesService,
    private readonly authService: AuthService,
  ) {}

  invite(
    workspaceId: string,
    invitedById: string,
    dto: InviteMemberDto,
  ): Promise<InvitationDto> {
    return inviteMemberUseCase(
      {
        repository: this.repository,
        getWorkspaceName: (id) => this.workspacesService.getName(id),
        findUserIdByEmail: (email) => this.authService.findUserIdByEmail(email),
        findMembership: (wsId, userId) =>
          this.workspacesService.findMembership(wsId, userId),
      },
      { workspaceId, email: dto.email, invitedById, role: dto.role },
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
      { repository: this.repository },
      { invitationId, workspaceId },
    );
  }

  listMine(callerEmail: string): Promise<InvitationDto[]> {
    return listMyInvitationsUseCase(
      { repository: this.repository },
      callerEmail,
    );
  }

  accept(
    invitationId: string,
    callerId: string,
    callerEmail: string,
  ): Promise<InvitationDto> {
    return acceptInvitationUseCase(
      {
        repository: this.repository,
        findMembership: (wsId, userId) =>
          this.workspacesService.findMembership(wsId, userId),
        addWorkspaceMember: (wsId, userId, role) =>
          this.workspacesService.addMember(wsId, userId, role),
      },
      { invitationId, callerId, callerEmail },
    );
  }

  decline(invitationId: string, callerEmail: string): Promise<InvitationDto> {
    return declineInvitationUseCase(
      { repository: this.repository },
      { invitationId, callerEmail },
    );
  }
}
