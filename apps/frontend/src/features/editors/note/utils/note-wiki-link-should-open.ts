type WikiLinkTransaction = {
  selection: { from: number };
  doc: { textBetween: (from: number, to: number) => string };
};

export function noteWikiLinkShouldOpen(tr: WikiLinkTransaction): boolean {
  const pos = tr.selection.from;
  if (pos === 0) return false;
  return tr.doc.textBetween(pos - 1, pos) === '[';
}
