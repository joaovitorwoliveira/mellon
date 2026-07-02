import {
  createExtension,
  getBlockInfoFromSelection,
  type Block,
  type BlockNoteEditor,
} from '@blocknote/core';

const CODE_BLOCK = 'codeBlock';

function isEmptyInlineBlock(block: Block): boolean {
  if (!Array.isArray(block.content)) {
    return true;
  }
  if (block.content.length === 0) {
    return true;
  }
  if (block.content.length === 1) {
    const item = block.content[0];
    return item.type === 'text' && !item.text;
  }
  return false;
}

function handleCodeBlockBoundary(
  editor: BlockNoteEditor,
  direction: 'backspace' | 'delete',
): boolean {
  const { selection } = editor.prosemirrorState;
  if (!selection.empty) {
    return false;
  }

  const blockInfo = getBlockInfoFromSelection(editor.prosemirrorState);
  if (!blockInfo.isBlockContainer) {
    return false;
  }

  const { blockContent } = blockInfo;
  const atStart = selection.from === blockContent.beforePos + 1;
  const atEnd = selection.from === blockContent.afterPos - 1;

  const { block, prevBlock, nextBlock } = editor.getTextCursorPosition();

  if (direction === 'backspace' && atStart) {
    if (block.type === CODE_BLOCK && prevBlock) {
      if (prevBlock.type === CODE_BLOCK) {
        return false;
      }
      if (isEmptyInlineBlock(prevBlock)) {
        editor.removeBlocks([prevBlock]);
        return true;
      }
      editor.setTextCursorPosition(prevBlock, 'end');
      return true;
    }

    if (prevBlock?.type === CODE_BLOCK) {
      editor.setTextCursorPosition(prevBlock, 'end');
      return true;
    }
  }

  if (direction === 'delete' && atEnd) {
    if (nextBlock?.type === CODE_BLOCK && block.type !== CODE_BLOCK) {
      editor.setTextCursorPosition(nextBlock, 'start');
      return true;
    }

    if (
      block.type === CODE_BLOCK &&
      nextBlock &&
      nextBlock.type !== CODE_BLOCK
    ) {
      editor.setTextCursorPosition(nextBlock, 'start');
      return true;
    }
  }

  return false;
}

export const noteCodeBlockBoundaryExtension = createExtension({
  key: 'note-code-block-boundary',
  runsBefore: ['code-block-keyboard-shortcuts'],
  keyboardShortcuts: {
    Backspace: ({ editor }) => handleCodeBlockBoundary(editor, 'backspace'),
    Delete: ({ editor }) => handleCodeBlockBoundary(editor, 'delete'),
  },
});
