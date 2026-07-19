import type { AssistantSessionDto } from '@mellon/shared';

import type { AssistantSessionWithMessages } from '../../types';
import { toAssistantMessageDto } from './to-assistant-message-dto.helper';

export function toAssistantSessionDto(session: AssistantSessionWithMessages): AssistantSessionDto {
  return {
    id: session.id,
    skillId: session.skillId,
    messages: session.messages.map(toAssistantMessageDto),
    createdAt: session.createdAt.toISOString(),
    updatedAt: session.updatedAt.toISOString(),
  };
}
