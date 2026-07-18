import { MELLON_FILE_LINK_SCHEME } from '@mellon/shared';

export function formatMarkdownFileLink(name: string, fileId: string): string {
  return `[${name}](${MELLON_FILE_LINK_SCHEME}${fileId})`;
}

export function insertMarkdownWikiLink(
  text: string,
  triggerStart: number,
  caretOffset: number,
  name: string,
  fileId: string,
): { text: string; caret: number } {
  const link = formatMarkdownFileLink(name, fileId);
  const nextText = text.slice(0, triggerStart) + link + text.slice(caretOffset);
  const caret = triggerStart + link.length;
  return { text: nextText, caret };
}
