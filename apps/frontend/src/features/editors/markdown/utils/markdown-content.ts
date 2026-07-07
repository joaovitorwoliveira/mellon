import type { JsonValue } from '@mellon/shared';

export function markdownFromContent(content: JsonValue): string {
  if (!content || typeof content !== 'object' || Array.isArray(content)) return '';
  const markdown = (content as { markdown?: unknown }).markdown;
  if (typeof markdown === 'string') return markdown;
  return legacyProseMirrorToMarkdown((content as { doc?: JsonValue }).doc);
}

export function markdownContentPayload(markdown: string): JsonValue {
  return { markdown };
}

function legacyProseMirrorToMarkdown(node: JsonValue | undefined): string {
  if (!node || typeof node !== 'object' || Array.isArray(node)) return '';

  const pm = node as {
    type?: string;
    text?: string;
    content?: JsonValue[];
    attrs?: { level?: number };
  };
  if (pm.type === 'text' && typeof pm.text === 'string') return pm.text;

  const inner = (pm.content ?? []).map(legacyProseMirrorToMarkdown).join('');

  if (pm.type === 'heading') {
    const level = pm.attrs?.level ?? 1;
    return `${'#'.repeat(level)} ${inner.trim()}\n\n`;
  }
  if (pm.type === 'paragraph') return `${inner}\n\n`;
  if (pm.type === 'bulletList') {
    const items = (pm.content ?? [])
      .map(legacyProseMirrorToMarkdown)
      .map((line) => `- ${line.trim()}`);
    return `${items.join('\n')}\n\n`;
  }
  if (pm.type === 'listItem') return inner;
  if (pm.type === 'codeBlock') return `\`\`\`\n${inner}\n\`\`\`\n\n`;
  return inner;
}
