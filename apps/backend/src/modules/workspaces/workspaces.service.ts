import { Injectable } from '@nestjs/common';
import type { WorkspaceDto, WorkspaceMemberDto } from '@mellon/shared';
import { getWorkspaceUseCase } from './core/use-cases/read/get-workspace.use-case';
import { listMembersUseCase } from './core/use-cases/read/list-members.use-case';
import { listWorkspacesUseCase } from './core/use-cases/read/list-workspaces.use-case';
import { createWorkspaceUseCase } from './core/use-cases/write/create-workspace.use-case';
import { deleteWorkspaceUseCase } from './core/use-cases/write/delete-workspace.use-case';
import { removeMemberUseCase } from './core/use-cases/write/remove-member.use-case';
import { updateWorkspaceUseCase } from './core/use-cases/write/update-workspace.use-case';
import type { CreateWorkspaceDto } from './dtos/create-workspace.dto';
import type { UpdateWorkspaceDto } from './dtos/update-workspace.dto';
import { WorkspacesRepository } from './workspaces.repository';

@Injectable()
export class WorkspacesService {
  constructor(private readonly repository: WorkspacesRepository) {}

  create(callerId: string, dto: CreateWorkspaceDto): Promise<WorkspaceDto> {
    return createWorkspaceUseCase(
      { repository: this.repository },
      { name: dto.name, ownerId: callerId },
    );
  }

  list(callerId: string): Promise<WorkspaceDto[]> {
    return listWorkspacesUseCase({ repository: this.repository }, callerId);
  }

  get(id: string, callerId: string): Promise<WorkspaceDto> {
    return getWorkspaceUseCase(
      { repository: this.repository },
      { id, callerId },
    );
  }

  update(
    id: string,
    callerId: string,
    dto: UpdateWorkspaceDto,
  ): Promise<WorkspaceDto> {
    return updateWorkspaceUseCase(
      { repository: this.repository },
      { id, callerId, name: dto.name },
    );
  }

  remove(id: string): Promise<void> {
    return deleteWorkspaceUseCase({ repository: this.repository }, { id });
  }

  listMembers(workspaceId: string): Promise<WorkspaceMemberDto[]> {
    return listMembersUseCase(
      { repository: this.repository },
      { workspaceId },
    );
  }

  removeMember(workspaceId: string, targetUserId: string): Promise<void> {
    return removeMemberUseCase(
      { repository: this.repository },
      { workspaceId, targetUserId },
    );
  }
}
