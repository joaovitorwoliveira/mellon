import { NotFoundException } from '@nestjs/common';

import type { WorkspaceMemberDto } from '@mellon/shared';

import type { WorkspaceRepositoryContract } from '../../../types';
import { toWorkspaceMemberDto } from '../../helpers/to-workspace-dto.helper';

export type ListMembersDeps = {
  repository: Pick<WorkspaceRepositoryContract, 'findById' | 'findMembers'>;
};

export type ListMembersInput = { workspaceId: string };

export async function listMembersUseCase(
  deps: ListMembersDeps,
  input: ListMembersInput,
): Promise<WorkspaceMemberDto[]> {
  const workspace = await deps.repository.findById(input.workspaceId);
  if (!workspace) {
    throw new NotFoundException('Workspace not found');
  }
  const members = await deps.repository.findMembers(input.workspaceId);
  return members.map((m) => toWorkspaceMemberDto(m, workspace.ownerId));
}
