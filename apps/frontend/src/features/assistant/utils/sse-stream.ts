import {
  ASSISTANT_STREAM_EVENT_TEXT_DELTA,
  type AssistantStreamEvent,
  type AssistantTextDeltaEvent,
} from '@mellon/shared';

const FRAME_SEPARATOR = '\n\n';
const DATA_FIELD = 'data:';

export type ParsedAssistantStreamChunk = {
  events: AssistantStreamEvent[];
  remainder: string;
};

export function parseAssistantStreamEvents(
  buffer: string,
  chunk: string,
): ParsedAssistantStreamChunk {
  const combined = (buffer + chunk).replace(/\r\n/g, '\n');
  const segments = combined.split(FRAME_SEPARATOR);
  const remainder = segments.pop() ?? '';

  const events = segments
    .map(extractEventData)
    .filter((data): data is string => data !== null)
    .map((data) => JSON.parse(data) as AssistantStreamEvent);

  return { events, remainder };
}

function extractEventData(frame: string): string | null {
  const dataLines = frame
    .split('\n')
    .filter((line) => line.startsWith(DATA_FIELD))
    .map(stripDataPrefix);

  if (dataLines.length === 0) return null;
  return dataLines.join('\n');
}

function stripDataPrefix(line: string): string {
  const withoutField = line.slice(DATA_FIELD.length);
  return withoutField.startsWith(' ') ? withoutField.slice(1) : withoutField;
}

export function accumulateAssistantText(events: AssistantStreamEvent[]): string {
  return events
    .filter(
      (event): event is AssistantTextDeltaEvent => event.type === ASSISTANT_STREAM_EVENT_TEXT_DELTA,
    )
    .reduce((text, event) => text + event.delta, '');
}
