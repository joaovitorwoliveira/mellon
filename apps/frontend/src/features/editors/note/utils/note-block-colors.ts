import {
  blockHasType,
  editorHasBlockWithType,
  type Block,
  type BlockNoteEditor,
} from '@blocknote/core';
import { useEditorState } from '@blocknote/react';
import { useCallback } from 'react';

export type NoteColorSection = {
  color: string;
  setColor: (color: string) => void;
};

export function blockSupportsTextColor(
  editor: BlockNoteEditor<any, any, any>,
  block: Block<any, any, any>,
) {
  return (
    blockHasType(block, editor, block.type, { textColor: 'string' }) &&
    editorHasBlockWithType(editor, block.type, { textColor: 'string' })
  );
}

export function blockSupportsBackgroundColor(
  editor: BlockNoteEditor<any, any, any>,
  block: Block<any, any, any>,
) {
  return (
    blockHasType(block, editor, block.type, { backgroundColor: 'string' }) &&
    editorHasBlockWithType(editor, block.type, { backgroundColor: 'string' })
  );
}

export function updateBlocksBackground(
  editor: BlockNoteEditor<any, any, any>,
  blocks: Block<any, any, any>[],
  color: string,
) {
  for (const target of blocks) {
    editor.updateBlock(target, { props: { backgroundColor: color } });
  }
  window.setTimeout(() => editor.focus(), 0);
}

export function updateBlocksTextColor(
  editor: BlockNoteEditor<any, any, any>,
  blocks: Block<any, any, any>[],
  color: string,
) {
  for (const target of blocks) {
    editor.updateBlock(target, {
      type: target.type,
      props: { textColor: color },
    });
  }
  window.setTimeout(() => editor.focus(), 0);
}

function readBlockColorState(
  editor: BlockNoteEditor<any, any, any>,
  block: Block<any, any, any> | undefined,
) {
  if (!block) return undefined;

  const hasText = blockSupportsTextColor(editor, block);
  const hasBackground = blockSupportsBackgroundColor(editor, block);

  if (!hasText && !hasBackground) {
    return undefined;
  }

  return {
    hasText,
    hasBackground,
    textColor: String(block.props.textColor ?? 'default'),
    backgroundColor: String(block.props.backgroundColor ?? 'default'),
  };
}

export function useNoteBlockColorState(
  editor: BlockNoteEditor<any, any, any>,
  block: Block<any, any, any> | undefined,
) {
  const blockId = block?.id;

  const state = useEditorState({
    editor,
    selector: ({ editor }) => {
      if (!blockId) return undefined;
      return readBlockColorState(editor, editor.getBlock(blockId));
    },
  });

  const setTextColor = useCallback(
    (color: string) => {
      if (!blockId) return;
      const current = editor.getBlock(blockId);
      if (!current || !blockSupportsTextColor(editor, current)) return;
      editor.updateBlock(current, {
        type: current.type,
        props: { textColor: color },
      });
      window.setTimeout(() => editor.focus(), 0);
    },
    [blockId, editor],
  );

  const setBackgroundColor = useCallback(
    (color: string) => {
      if (!blockId) return;
      const current = editor.getBlock(blockId);
      if (!current || !blockSupportsBackgroundColor(editor, current)) return;
      editor.updateBlock(current, { props: { backgroundColor: color } });
      window.setTimeout(() => editor.focus(), 0);
    },
    [blockId, editor],
  );

  if (!state) return undefined;

  return {
    text: state.hasText
      ? { color: state.textColor, setColor: setTextColor }
      : undefined,
    background: state.hasBackground
      ? { color: state.backgroundColor, setColor: setBackgroundColor }
      : undefined,
    previewTextColor: state.textColor,
    previewBackgroundColor: state.backgroundColor,
  };
}

export function useNoteBlocksColorState(
  editor: BlockNoteEditor<any, any, any>,
  blocks: Block<any, any, any>[],
) {
  const primaryBlock = blocks[0];
  const blockIds = blocks.map((item) => item.id).join(',');

  const state = useEditorState({
    editor,
    selector: ({ editor }) => {
      if (!primaryBlock) return undefined;
      return readBlockColorState(editor, editor.getBlock(primaryBlock.id));
    },
  });

  const setTextColor = useCallback(
    (color: string) => {
      const targets = blockIds
        .split(',')
        .map((id) => editor.getBlock(id))
        .filter((item): item is Block<any, any, any> => item !== undefined);
      updateBlocksTextColor(editor, targets, color);
    },
    [blockIds, editor],
  );

  const setBackgroundColor = useCallback(
    (color: string) => {
      const targets = blockIds
        .split(',')
        .map((id) => editor.getBlock(id))
        .filter((item): item is Block<any, any, any> => item !== undefined);
      updateBlocksBackground(editor, targets, color);
    },
    [blockIds, editor],
  );

  if (!state) return undefined;

  return {
    text: state.hasText
      ? { color: state.textColor, setColor: setTextColor }
      : undefined,
    background: state.hasBackground
      ? { color: state.backgroundColor, setColor: setBackgroundColor }
      : undefined,
    previewTextColor: state.textColor,
    previewBackgroundColor: state.backgroundColor,
  };
}
