import type { BlockNoteEditor } from '@blocknote/core';
import { SuggestionMenu } from '@blocknote/core/extensions';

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

export function stripSlashCommandPrefix(editor: BlockNoteEditor) {
  const suggestionMenu = editor.getExtension(SuggestionMenu);
  if (suggestionMenu?.shown()) {
    suggestionMenu.clearQuery();
    return;
  }

  const { block } = editor.getTextCursorPosition();
  if (!Array.isArray(block.content)) return;

  const text = inlinePlainText(block.content);
  const slashIndex = text.lastIndexOf('/');
  if (slashIndex === -1) return;

  const before = text.slice(0, slashIndex);
  editor.updateBlock(block, { content: before.length > 0 ? before : [] });
  const updated = editor.getBlock(block.id);
  if (updated) {
    editor.setTextCursorPosition(updated, 'end');
  }
}
