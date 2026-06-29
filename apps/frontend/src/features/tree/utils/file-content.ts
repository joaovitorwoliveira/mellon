import type { JsonValue } from '@mellon/shared';

export function textFromContent(content: JsonValue): string {
  if (!content || typeof content !== 'object' || Array.isArray(content)) return '';
  const text = (content as { text?: unknown }).text;
  return typeof text === 'string' ? text : '';
}

export function markdownPreviewFromContent(content: JsonValue): string {
  if (!content || typeof content !== 'object' || Array.isArray(content)) return '';
  const doc = (content as { doc?: JsonValue }).doc;
  return proseMirrorToText(doc).trim();
}

function proseMirrorToText(node: JsonValue): string {
  if (!node || typeof node !== 'object' || Array.isArray(node)) return '';

  const pm = node as { type?: string; text?: string; content?: JsonValue[] };
  if (pm.type === 'text' && typeof pm.text === 'string') return pm.text;

  const inner = (pm.content ?? []).map(proseMirrorToText).join('');
  if (pm.type === 'paragraph' || pm.type === 'heading') return `${inner}\n\n`;
  return inner;
}
