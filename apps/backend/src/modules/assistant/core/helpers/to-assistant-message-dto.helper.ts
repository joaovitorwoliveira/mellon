import type { AssistantMessage } from '@prisma/client';

import type {
  AssistantMessageDto,
  AssistantMessageRole,
  AssistantMessageStatus,
} from '@mellon/shared';

const ROLE_MAP: Record<AssistantMessage['role'], AssistantMessageRole> = {
  USER: 'user',
  ASSISTANT: 'assistant',
};

const STATUS_MAP: Record<AssistantMessage['status'], AssistantMessageStatus> = {
  COMPLETE: 'complete',
  INCOMPLETE: 'incomplete',
  FAILED: 'failed',
};

export function toAssistantMessageDto(message: AssistantMessage): AssistantMessageDto {
  return {
    id: message.id,
    role: ROLE_MAP[message.role],
    content: message.content,
    status: STATUS_MAP[message.status],
    createdAt: message.createdAt.toISOString(),
  };
}
