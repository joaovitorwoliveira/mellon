import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { WorkspaceRepositoryContract } from '../../../types';

export type RemoveMemberDeps = {
  repository: Pick<
    WorkspaceRepositoryContract,
    'findById' | 'findMembers' | 'removeMember'
  >;
};

export type RemoveMemberInput = {
  workspaceId: string;
  targetUserId: string;
};

export async function removeMemberUseCase(
  deps: RemoveMemberDeps,
  input: RemoveMemberInput,
): Promise<void> {
  const workspace = await deps.repository.findById(input.workspaceId);
  if (!workspace) {
    throw new NotFoundException('Workspace not found');
  }
  if (workspace.ownerId === input.targetUserId) {
    throw new BadRequestException('The workspace owner cannot be removed');
  }
  const members = await deps.repository.findMembers(input.workspaceId);
  const isMember = members.some((m) => m.userId === input.targetUserId);
  if (!isMember) {
    throw new NotFoundException('Member not found');
  }
  await deps.repository.removeMember(input.workspaceId, input.targetUserId);
}
