import { DEFAULT_SKILL_ID, type AssistantSessionDto } from '@mellon/shared';

import type { AssistantRepositoryContract } from '../../../types';
import { toAssistantSessionDto } from '../../helpers/to-assistant-session-dto.helper';

export type GetSessionDeps = {
  repository: Pick<AssistantRepositoryContract, 'findOrCreateSession'>;
};

export type GetSessionInput = {
  workspaceId: string;
  userId: string;
};

export async function getSessionUseCase(
  deps: GetSessionDeps,
  input: GetSessionInput,
): Promise<AssistantSessionDto> {
  const session = await deps.repository.findOrCreateSession(
    input.workspaceId,
    input.userId,
    DEFAULT_SKILL_ID,
  );
  return toAssistantSessionDto(session);
}
