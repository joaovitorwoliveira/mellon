import type { AssistantMessage } from '@prisma/client';

import { estimateTokenCount } from '../../../../common/helpers/estimate-tokens.helper';
import type { LlmMessage } from '../../../../llm/types';

export const MAX_PROMPT_TOKENS = 24_000;

export type HistoryTurn = Pick<AssistantMessage, 'role' | 'content'>;

export type PromptContextFile = {
  name: string;
  body: string;
  kind: 'open' | 'mention';
};

export type AssembledPrompt = {
  messages: LlmMessage[];
  truncated: boolean;
};

function toLlmRole(role: HistoryTurn['role']): LlmMessage['role'] {
  return role === 'USER' ? 'user' : 'assistant';
}

function formatContextBlock(files: PromptContextFile[]): string | null {
  const parts = files
    .filter((file) => file.body.length > 0)
    .map((file) => {
      const heading =
        file.kind === 'open'
          ? `## Currently open file: ${file.name}`
          : `## Mentioned file: ${file.name}`;
      return `${heading}\n\n${file.body}`;
    });
  if (parts.length === 0) return null;
  return parts.join('\n\n');
}

export function assemblePromptMessages(
  history: HistoryTurn[],
  newUserContent: string,
  maxTokens: number = MAX_PROMPT_TOKENS,
  contextFiles: PromptContextFile[] = [],
): AssembledPrompt {
  const contextBlock = formatContextBlock(contextFiles);
  const reserved =
    estimateTokenCount(newUserContent) + (contextBlock ? estimateTokenCount(contextBlock) : 0);

  const included: HistoryTurn[] = [];
  let remaining = maxTokens - reserved;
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
    ...(contextBlock ? [{ role: 'user' as const, content: contextBlock }] : []),
    ...included.map((turn) => ({ role: toLlmRole(turn.role), content: turn.content })),
    { role: 'user' as const, content: newUserContent },
  ];

  return { messages, truncated: cutoffIndex > 0 };
}
