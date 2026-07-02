import {
  createExtension,
  getBlockInfoFromResolvedPos,
  type BlockNoteEditor,
} from '@blocknote/core';

function removeNodeSelectionBlocks(editor: BlockNoteEditor): boolean {
  const { selection } = editor.prosemirrorState;
  if (!('node' in selection)) {
    return false;
  }

  const blockInfo = getBlockInfoFromResolvedPos(
    editor.prosemirrorState.doc.resolve(selection.from),
  );
  if (!blockInfo.isBlockContainer) {
    return false;
  }

  const blockId = blockInfo.bnBlock.node.attrs.id as string | undefined;
  if (!blockId) {
    return false;
  }

  editor.removeBlocks([blockId]);
  return true;
}

function removeMultiBlockSelection(editor: BlockNoteEditor): boolean {
  const selection = editor.getSelection();
  if (!selection || selection.blocks.length <= 1) {
    return false;
  }

  editor.removeBlocks(selection.blocks);
  return true;
}

function handleBlockDelete(editor: BlockNoteEditor): boolean {
  if ('node' in editor.prosemirrorState.selection) {
    return removeNodeSelectionBlocks(editor);
  }

  return removeMultiBlockSelection(editor);
}

export const noteBlockDeleteExtension = createExtension({
  key: 'note-block-delete',
  runsBefore: ['code-block-keyboard-shortcuts'],
  keyboardShortcuts: {
    Backspace: ({ editor }) => handleBlockDelete(editor),
    Delete: ({ editor }) => handleBlockDelete(editor),
  },
});
