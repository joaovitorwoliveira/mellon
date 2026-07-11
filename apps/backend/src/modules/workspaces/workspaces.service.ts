import { Injectable, NotFoundException } from '@nestjs/common';
import type { WorkspaceRole } from '@prisma/client';

import type { Locale, WorkspaceDto, WorkspaceMemberDto } from '@mellon/shared';

import { AuthService } from '../auth/auth.service';
import { getWorkspaceUseCase } from './core/use-cases/read/get-workspace.use-case';
import { listMembersUseCase } from './core/use-cases/read/list-members.use-case';
import { listWorkspacesUseCase } from './core/use-cases/read/list-workspaces.use-case';
import { addMemberUseCase } from './core/use-cases/write/add-member.use-case';
import { createWorkspaceUseCase } from './core/use-cases/write/create-workspace.use-case';
import { deleteWorkspaceUseCase } from './core/use-cases/write/delete-workspace.use-case';
import { leaveWorkspaceUseCase } from './core/use-cases/write/leave-workspace.use-case';
import { removeMemberUseCase } from './core/use-cases/write/remove-member.use-case';
import { updateMemberRoleUseCase } from './core/use-cases/write/update-member-role.use-case';
import { updateWorkspaceUseCase } from './core/use-cases/write/update-workspace.use-case';
import type { CreateWorkspaceDto } from './dtos/create-workspace.dto';
import type { UpdateWorkspaceDto } from './dtos/update-workspace.dto';
import { WorkspacesRepository } from './workspaces.repository';

@Injectable()
export class WorkspacesService {
  constructor(
    private readonly repository: WorkspacesRepository,
    private readonly authService: AuthService,
  ) {}

  create(callerId: string, dto: CreateWorkspaceDto, locale?: Locale): Promise<WorkspaceDto> {
    return createWorkspaceUseCase(
      {
        repository: this.repository,
        findPlanById: (userId) => this.authService.findPlanById(userId),
      },
      { name: dto.name, ownerId: callerId, locale },
    );
  }

  list(callerId: string): Promise<WorkspaceDto[]> {
    return listWorkspacesUseCase(
      {
        repository: this.repository,
        findPlansByIds: (userIds) => this.authService.findPlansByIds(userIds),
      },
      callerId,
    );
  }

  get(id: string, callerId: string): Promise<WorkspaceDto> {
    return getWorkspaceUseCase(
      {
        repository: this.repository,
        findPlansByIds: (userIds) => this.authService.findPlansByIds(userIds),
      },
      { id, callerId },
    );
  }

  update(id: string, callerId: string, dto: UpdateWorkspaceDto): Promise<WorkspaceDto> {
    return updateWorkspaceUseCase(
      {
        repository: this.repository,
        findPlansByIds: (userIds) => this.authService.findPlansByIds(userIds),
      },
      { id, callerId, name: dto.name },
    );
  }

  remove(id: string): Promise<void> {
    return deleteWorkspaceUseCase({ repository: this.repository }, { id });
  }

  listMembers(workspaceId: string): Promise<WorkspaceMemberDto[]> {
    return listMembersUseCase({ repository: this.repository }, { workspaceId });
  }

  async getName(id: string): Promise<string> {
    const workspace = await this.repository.findById(id);
    if (!workspace) throw new NotFoundException('Workspace not found');
    return workspace.name;
  }

  findById(id: string): Promise<{ ownerId: string } | null> {
    return this.repository
      .findById(id)
      .then((workspace) => (workspace ? { ownerId: workspace.ownerId } : null));
  }

  findMembership(
    workspaceId: string,
    userId: string,
  ): Promise<{ id: string; role: WorkspaceRole } | null> {
    return this.repository.findMembership(workspaceId, userId);
  }

  countMembers(workspaceId: string): Promise<number> {
    return this.repository.countMembers(workspaceId);
  }

  addMember(workspaceId: string, userId: string, role?: WorkspaceRole): Promise<void> {
    return addMemberUseCase({ repository: this.repository }, { workspaceId, userId, role });
  }

  removeMember(workspaceId: string, targetUserId: string): Promise<void> {
    return removeMemberUseCase({ repository: this.repository }, { workspaceId, targetUserId });
  }

  leave(workspaceId: string, callerId: string): Promise<void> {
    return leaveWorkspaceUseCase({ repository: this.repository }, { workspaceId, callerId });
  }

  updateMemberRole(workspaceId: string, targetUserId: string, role: WorkspaceRole): Promise<void> {
    return updateMemberRoleUseCase(
      { repository: this.repository },
      { workspaceId, targetUserId, role },
    );
  }
}
