import type { AssistantMessage } from '@prisma/client';

import {
  assemblePromptMessages,
  type HistoryTurn,
  type PromptContextFile,
} from '../assemble-prompt-messages.helper';

function turn(role: AssistantMessage['role'], content: string): HistoryTurn {
  return { role, content };
}

describe('assemblePromptMessages', () => {
  it('includes all history and the new turn when everything fits', () => {
    const history = [turn('USER', 'hello'), turn('ASSISTANT', 'hi there')];

    const result = assemblePromptMessages(history, 'what next?', 1000);

    expect(result.truncated).toBe(false);
    expect(result.messages).toEqual([
      { role: 'user', content: 'hello' },
      { role: 'assistant', content: 'hi there' },
      { role: 'user', content: 'what next?' },
    ]);
  });

  it('drops the oldest turns first, keeping a contiguous run of the most recent', () => {
    const history = [
      turn('USER', 'a'.repeat(400)),
      turn('ASSISTANT', 'b'.repeat(400)),
      turn('USER', 'c'.repeat(40)),
      turn('ASSISTANT', 'd'.repeat(40)),
    ];

    const result = assemblePromptMessages(history, 'new message', 40);

    expect(result.truncated).toBe(true);
    expect(result.messages).toEqual([
      { role: 'user', content: 'c'.repeat(40) },
      { role: 'assistant', content: 'd'.repeat(40) },
      { role: 'user', content: 'new message' },
    ]);
  });

  it('drops a single most-recent turn entirely when it alone exceeds the ceiling', () => {
    const history = [turn('USER', 'short'), turn('ASSISTANT', 'x'.repeat(10_000))];

    const result = assemblePromptMessages(history, 'new message', 50);

    expect(result.truncated).toBe(true);
    expect(result.messages).toEqual([{ role: 'user', content: 'new message' }]);
  });

  it('is not truncated when there is no history to drop, even if the new message alone is large', () => {
    const result = assemblePromptMessages([], 'x'.repeat(10_000), 50);

    expect(result.truncated).toBe(false);
    expect(result.messages).toEqual([{ role: 'user', content: 'x'.repeat(10_000) }]);
  });

  it('prepends open and mentioned file context before the conversation turns', () => {
    const history = [turn('USER', 'hello'), turn('ASSISTANT', 'hi')];
    const contextFiles: PromptContextFile[] = [
      { name: 'open.md', body: 'open body', kind: 'open' },
      { name: 'mention.md', body: 'mention body', kind: 'mention' },
    ];

    const result = assemblePromptMessages(history, 'what next?', 1000, contextFiles);

    expect(result.truncated).toBe(false);
    expect(result.messages).toEqual([
      {
        role: 'user',
        content:
          '## Currently open file: open.md\n\nopen body\n\n## Mentioned file: mention.md\n\nmention body',
      },
      { role: 'user', content: 'hello' },
      { role: 'assistant', content: 'hi' },
      { role: 'user', content: 'what next?' },
    ]);
  });

  it('skips context files with empty bodies', () => {
    const contextFiles: PromptContextFile[] = [
      { name: 'empty.md', body: '', kind: 'mention' },
      { name: 'kept.md', body: 'kept', kind: 'mention' },
    ];

    const result = assemblePromptMessages([], 'hi', 1000, contextFiles);

    expect(result.messages).toEqual([
      { role: 'user', content: '## Mentioned file: kept.md\n\nkept' },
      { role: 'user', content: 'hi' },
    ]);
  });
});
