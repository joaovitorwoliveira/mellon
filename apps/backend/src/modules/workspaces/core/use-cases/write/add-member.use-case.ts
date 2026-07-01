import type { WorkspaceRepositoryContract } from '../../../types';

export type AddMemberDeps = {
  repository: Pick<WorkspaceRepositoryContract, 'addMember'>;
};

export type AddMemberInput = {
  workspaceId: string;
  userId: string;
  role?: import('@prisma/client').WorkspaceRole;
};

export async function addMemberUseCase(
  deps: AddMemberDeps,
  input: AddMemberInput,
): Promise<void> {
  await deps.repository.addMember(input.workspaceId, input.userId, input.role);
}
