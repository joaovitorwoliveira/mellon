export type MarkdownWikiLinkTrigger = {
  triggerStart: number;
  query: string;
};

const WIKI_LINK_OPEN = '[[';

export function detectMarkdownWikiLinkTrigger(
  text: string,
  caretOffset: number,
): MarkdownWikiLinkTrigger | null {
  if (caretOffset < 0 || caretOffset > text.length) return null;

  const beforeCaret = text.slice(0, caretOffset);
  const triggerStart = beforeCaret.lastIndexOf(WIKI_LINK_OPEN);
  if (triggerStart === -1) return null;

  const queryStart = triggerStart + WIKI_LINK_OPEN.length;
  if (caretOffset < queryStart) return null;

  const query = text.slice(queryStart, caretOffset);
  if (/[\n\r\]]/.test(query)) return null;

  return { triggerStart, query };
}
