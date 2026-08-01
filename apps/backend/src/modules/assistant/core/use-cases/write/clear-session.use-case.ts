import type { AssistantRepositoryContract } from '../../../types';

export type ClearSessionDeps = {
  repository: Pick<AssistantRepositoryContract, 'deleteSession'>;
};

export type ClearSessionInput = {
  workspaceId: string;
  userId: string;
};

export async function clearSessionUseCase(
  deps: ClearSessionDeps,
  input: ClearSessionInput,
): Promise<void> {
  await deps.repository.deleteSession(input.workspaceId, input.userId);
}
