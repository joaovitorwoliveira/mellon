import type { NoteEditor } from './note-blocknote-schema';

function inlinePlainText(content: unknown): string {
  if (!Array.isArray(content)) return '';
  return content
    .map((piece) => {
      if (typeof piece === 'string') return piece;
      if (
        piece &&
        typeof piece === 'object' &&
        'type' in piece &&
        (piece as { type: string }).type === 'text' &&
        'text' in piece &&
        typeof (piece as { text: unknown }).text === 'string'
      ) {
        return (piece as { text: string }).text;
      }
      return '';
    })
    .join('');
}

export function stripExtraWikiLinkBracket(editor: NoteEditor): void {
  const { block } = editor.getTextCursorPosition();
  if (!Array.isArray(block.content)) return;

  const text = inlinePlainText(block.content);
  if (!text.endsWith('[')) return;

  const without = text.slice(0, -1);
  editor.updateBlock(block, { content: without.length > 0 ? without : [] });
  const updated = editor.getBlock(block.id);
  if (updated) {
    editor.setTextCursorPosition(updated, 'end');
  }
}
