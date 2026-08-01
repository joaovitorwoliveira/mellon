export type AssistantMentionTrigger = {
  triggerStart: number;
  query: string;
};

export function detectAssistantMentionTrigger(
  text: string,
  caretOffset: number,
): AssistantMentionTrigger | null {
  if (caretOffset < 1 || caretOffset > text.length) return null;

  const beforeCaret = text.slice(0, caretOffset);
  const triggerStart = beforeCaret.lastIndexOf('@');
  if (triggerStart === -1) return null;

  if (triggerStart > 0) {
    const prev = beforeCaret[triggerStart - 1];
    if (prev && /[\w.]/.test(prev)) return null;
  }

  const query = text.slice(triggerStart + 1, caretOffset);
  if (/[\n\r@]/.test(query)) return null;
  if (/\s/.test(query)) return null;

  return { triggerStart, query };
}
