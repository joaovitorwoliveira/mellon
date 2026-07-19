export function insertAssistantMention(
  text: string,
  triggerStart: number,
  caretOffset: number,
  name: string,
): { text: string; caret: number } {
  const mention = `@${name}`;
  const nextText = text.slice(0, triggerStart) + mention + text.slice(caretOffset);
  const caret = triggerStart + mention.length;
  return { text: nextText, caret };
}
