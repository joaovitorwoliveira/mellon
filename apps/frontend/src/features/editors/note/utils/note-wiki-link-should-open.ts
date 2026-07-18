import type { Transaction } from 'prosemirror-state';

export function noteWikiLinkShouldOpen(tr: Transaction): boolean {
  const pos = tr.selection.from;
  if (pos === 0) return false;
  return tr.doc.textBetween(pos - 1, pos) === '[';
}
