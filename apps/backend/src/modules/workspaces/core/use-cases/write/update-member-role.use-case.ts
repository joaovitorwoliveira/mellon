import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { WorkspaceRole } from '@prisma/client';
import type { WorkspaceRepositoryContract } from '../../../types';

export type UpdateMemberRoleDeps = {
  repository: Pick<
    WorkspaceRepositoryContract,
    'findById' | 'findMembership' | 'updateMemberRole'
  >;
};

export type UpdateMemberRoleInput = {
  workspaceId: string;
  targetUserId: string;
  role: WorkspaceRole;
};

export async function updateMemberRoleUseCase(
  deps: UpdateMemberRoleDeps,
  input: UpdateMemberRoleInput,
): Promise<void> {
  if (input.role === 'OWNER') {
    throw new BadRequestException('Cannot assign the owner role');
  }
  const workspace = await deps.repository.findById(input.workspaceId);
  if (!workspace) {
    throw new NotFoundException('Workspace not found');
  }
  if (workspace.ownerId === input.targetUserId) {
    throw new BadRequestException(
      "The workspace owner's role cannot be changed",
    );
  }
  const membership = await deps.repository.findMembership(
    input.workspaceId,
    input.targetUserId,
  );
  if (!membership) {
    throw new NotFoundException('Member not found');
  }
  await deps.repository.updateMemberRole(
    input.workspaceId,
    input.targetUserId,
    input.role,
  );
}
