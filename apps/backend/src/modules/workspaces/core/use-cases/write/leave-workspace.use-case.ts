import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { WorkspaceRepositoryContract } from '../../../types';

export type LeaveWorkspaceDeps = {
  repository: Pick<
    WorkspaceRepositoryContract,
    'findById' | 'findMembership' | 'removeMember'
  >;
};

export type LeaveWorkspaceInput = {
  workspaceId: string;
  callerId: string;
};

export async function leaveWorkspaceUseCase(
  deps: LeaveWorkspaceDeps,
  input: LeaveWorkspaceInput,
): Promise<void> {
  const workspace = await deps.repository.findById(input.workspaceId);
  if (!workspace) {
    throw new NotFoundException('Workspace not found');
  }
  if (workspace.ownerId === input.callerId) {
    throw new BadRequestException(
      'The workspace owner cannot leave their own workspace',
    );
  }
  const membership = await deps.repository.findMembership(
    input.workspaceId,
    input.callerId,
  );
  if (!membership) {
    throw new NotFoundException('Membership not found');
  }
  await deps.repository.removeMember(input.workspaceId, input.callerId);
}
