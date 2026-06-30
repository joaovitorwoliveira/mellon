import type { JsonValue } from '@mellon/shared';

export function textFromContent(content: JsonValue): string {
  if (!content || typeof content !== 'object' || Array.isArray(content)) return '';
  const text = (content as { text?: unknown }).text;
  return typeof text === 'string' ? text : '';
}

export function textContentPayload(text: string): JsonValue {
  return { text };
}
