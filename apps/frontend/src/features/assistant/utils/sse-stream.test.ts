import { describe, expect, it } from 'vitest';

import {
  ASSISTANT_STREAM_EVENT_COMPLETION,
  ASSISTANT_STREAM_EVENT_TEXT_DELTA,
  type AssistantUsageDto,
} from '@mellon/shared';

import { accumulateAssistantText, parseAssistantStreamEvents } from './sse-stream';

const STUB_USAGE: AssistantUsageDto = {
  inputTokens: 1,
  outputTokens: 1,
  totalTokens: 2,
  limit: 100,
  remaining: 98,
  unlimited: false,
  periodStart: '2026-01-01',
  periodEnd: '2026-02-01',
};

describe('parseAssistantStreamEvents', () => {
  it('assembles a frame that arrives split across two ordered chunks', () => {
    const first = parseAssistantStreamEvents(
      '',
      'data: {"type":"text_delta","delta":"Hel"}\n\ndata: {"type":"text_del',
    );
    expect(first.events).toEqual([{ type: ASSISTANT_STREAM_EVENT_TEXT_DELTA, delta: 'Hel' }]);

    const second = parseAssistantStreamEvents(first.remainder, 'ta","delta":"lo"}\n\n');
    expect(second.events).toEqual([{ type: ASSISTANT_STREAM_EVENT_TEXT_DELTA, delta: 'lo' }]);
    expect(second.remainder).toBe('');

    expect(accumulateAssistantText([...first.events, ...second.events])).toBe('Hello');
  });

  it('assembles multiple events delivered in a single chunk, in order', () => {
    const chunk =
      'data: {"type":"text_delta","delta":"a"}\n\n' +
      'data: {"type":"text_delta","delta":"b"}\n\n' +
      'data: {"type":"completion","messageId":"m1","usage":{"inputTokens":1,"outputTokens":1,"totalTokens":2,"limit":100,"remaining":98,"periodStart":"2026-01-01","periodEnd":"2026-02-01"}}\n\n';

    const { events, remainder } = parseAssistantStreamEvents('', chunk);

    expect(events.map((event) => event.type)).toEqual([
      ASSISTANT_STREAM_EVENT_TEXT_DELTA,
      ASSISTANT_STREAM_EVENT_TEXT_DELTA,
      ASSISTANT_STREAM_EVENT_COMPLETION,
    ]);
    expect(accumulateAssistantText(events)).toBe('ab');
    expect(remainder).toBe('');
  });

  it('holds an incomplete trailing frame without throwing when the stream ends mid-message', () => {
    const { events, remainder } = parseAssistantStreamEvents(
      '',
      'data: {"type":"text_delta","delta":"partial',
    );

    expect(events).toEqual([]);
    expect(remainder).toBe('data: {"type":"text_delta","delta":"partial');
  });

  it('carries an incomplete frame across a chunk boundary and resolves it once the terminator arrives', () => {
    const first = parseAssistantStreamEvents('', 'data: {"type":"text_delta","delta":"part');
    expect(first.events).toEqual([]);

    const second = parseAssistantStreamEvents(first.remainder, 'ial"}\n\n');
    expect(second.events).toEqual([{ type: ASSISTANT_STREAM_EVENT_TEXT_DELTA, delta: 'partial' }]);
    expect(second.remainder).toBe('');
  });
});

describe('accumulateAssistantText', () => {
  it('ignores non text-delta events', () => {
    const events = [
      { type: ASSISTANT_STREAM_EVENT_TEXT_DELTA, delta: 'foo' } as const,
      { type: ASSISTANT_STREAM_EVENT_COMPLETION, messageId: 'm1', usage: STUB_USAGE } as const,
    ];

    expect(accumulateAssistantText(events)).toBe('foo');
  });
});
