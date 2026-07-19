import type { AssistantMessage } from '@prisma/client';

import { estimateTokenCount } from '../../../../common/helpers/estimate-tokens.helper';
import type { LlmMessage } from '../../../../llm/types';

export const MAX_PROMPT_TOKENS = 24_000;

export type HistoryTurn = Pick<AssistantMessage, 'role' | 'content'>;

export type AssembledPrompt = {
  messages: LlmMessage[];
  truncated: boolean;
};

function toLlmRole(role: HistoryTurn['role']): LlmMessage['role'] {
  return role === 'USER' ? 'user' : 'assistant';
}

export function assemblePromptMessages(
  history: HistoryTurn[],
  newUserContent: string,
  maxTokens: number = MAX_PROMPT_TOKENS,
): AssembledPrompt {
  const remainingAfterNewTurn = maxTokens - estimateTokenCount(newUserContent);

  const included: HistoryTurn[] = [];
  let remaining = remainingAfterNewTurn;
  let cutoffIndex = history.length;

  for (let index = history.length - 1; index >= 0; index -= 1) {
    const turn = history[index];
    const turnTokens = estimateTokenCount(turn.content);
    if (turnTokens > remaining) {
      cutoffIndex = index + 1;
      break;
    }
    included.unshift(turn);
    remaining -= turnTokens;
    cutoffIndex = index;
  }

  const messages: LlmMessage[] = [
    ...included.map((turn) => ({ role: toLlmRole(turn.role), content: turn.content })),
    { role: 'user' as const, content: newUserContent },
  ];

  return { messages, truncated: cutoffIndex > 0 };
}
